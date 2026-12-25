/*
 *  Colditz Escape - Rewritten Engine for "Escape From Colditz"
 *  Embedded port layer, derived from work copyright (C) 2008-2025 Aperture Software
 *
 *  This program is free software; you can redistribute it and/or modify
 *  it under the terms of the GNU General Public License as published by
 *  the Free Software Foundation; either version 3 of the License, or
 *  (at your option) any later version. See docs/licenses/GPL/LICENSE.txt.
 *  It comes with ABSOLUTELY NO WARRANTY.
 *
 *  hint.c: works out what the current prisoner should do next
 *
 *  To get away, a prisoner needs German papers, and has to walk off the edge of the map. Room 111 has a door that
 *  opens outside of the walls. So the way goes to the closest papers, then to that room, and if a door on the way
 *  needs a key, to the closest key first. Doors between rooms are certain. Out of doors we don't know who can walk
 *  where, so hosts should only give the direction there.
 */
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include "../low-level.h"
#include "../colditz.h"
#include "../graphics.h"
#include "../game.h"
#include "colditz_embed.h"
#include "embed_internal.h"

extern uint32_t authorized_ptr;
extern uint8_t  over_prop, over_prop_id;

#define NODES       (ROOM_TUNNEL + 2)
#define OUTSIDE     ROOM_TUNNEL         /* the grounds, and a yard that is cut off from them */
#define YARD        (ROOM_TUNNEL + 1)
#define GATE_ROOM   111
#define GATE_MASK   100                 /* removable walls when coming out of there */
#define MAX_DOORS   1500
#define NO_KEY      1000                /* cost of a door that can't be opened yet */
#define VIA_OUTSIDE 8

#define door embed_door
#define nb_doors embed_nb_doors
s_door embed_door[MAX_DOORS];
int embed_nb_doors;
static int cost[NODES], by[NODES];      /* cheapest way to every room, and the door it ends with */

static bool is_door(uint32_t tile)
{
    int i;
    for (i = 0; i < NB_EXITS; i++)
        if (readword(fbuffer[LOADER], EXIT_TILES_LIST + 2*i) == tile)
            return true;
    return false;
}

static void add_door(int from, int to, int nr, int x, int y2, uint8_t flags)
{
    if (nb_doors < MAX_DOORS)
        door[nb_doors++] = (s_door){ (int16_t)from, (int16_t)to, (int16_t)x, (int16_t)y2, (flags & 0x10) ? 0 : (flags & 0x60) >> 5, (uint8_t)nr };
}

void embed_find_doors(void)
{
    int room, x, y, w, h;
    nb_doors = 0;
    for (room = 0; room < ROOM_TUNNEL; room++)
    {
        uint32_t o = readlong(fbuffer[ROOMS], CRM_OFFSETS_START + 4*room);
        uint8_t done = 0;
        if (o == 0xFFFFFFFF)
            continue;
        o += CRM_ROOMS_START;
        h = readword(fbuffer[ROOMS], o);
        w = readword(fbuffer[ROOMS], o + 2);
        for (y = 0; y < h; y++)
            for (x = 0; x < w; x++)
            {
                uint16_t t = readword(fbuffer[ROOMS], o + 4 + 2*(y*w + x)), to;
                int nr = t & 0xF;
                if (nr < 1 || nr > 8 || (done & (1 << (nr - 1))) || !is_door(t >> 7))
                    continue;
                done |= 1 << (nr - 1);
                to = readword(fbuffer[ROOMS], ROOMS_EXITS_BASE + (room << 4) + 2*(nr - 1));
                if (to & 0x8000)
                {
                    int out = (to & 0xF8) >> 3, place = (out == 1 || out == 2) ? YARD : OUTSIDE;
                    add_door(room, place, nr, 32*x + 16, 32*y + 16, t & 0xFF);
                    add_door(place, room, nr, 32*readword(fbuffer[ROOMS], 8*out + 6) + 16, 32*readword(fbuffer[ROOMS], 8*out + 4) + 16,
                        readbyte(fbuffer[ROOMS], 8*out));
                }
                else if (to < ROOM_TUNNEL)
                    add_door(room, to, nr, 32*x + 16, 32*y + 16, t & 0xFF);
            }
    }
}

static int door_cost(const s_door* d)
{
    int c = (d->to >= OUTSIDE) ? VIA_OUTSIDE : 1;
    if (d->lock == 0)
        return c;
    return c + (props[current_nation][d->lock] ? 1 : NO_KEY);
}

static void find_ways(int from)
{
    int i;
    bool again = true;
    for (i = 0; i < NODES; i++)
    {
        cost[i] = 1 << 28;
        by[i] = -1;
    }
    cost[from] = 0;
    while (again)
    {
        again = false;
        for (i = 0; i < nb_doors; i++)
        {
            int c = cost[door[i].from] + door_cost(&door[i]);
            if (cost[door[i].from] < (1 << 28) && c < cost[door[i].to])
            {
                cost[door[i].to] = c;
                by[door[i].to] = i;
                again = true;
            }
        }
    }
}

/* The closest room with an item in it, or -1 */
static int closest(int item, int max_cost)
{
    uint32_t o;
    int best = -1;
    for (o = 2; o < 8u*nb_objects + 2; o += 8)
    {
        int room = readword(fbuffer[OBJECTS], o);
        if (readbyte(fbuffer[OBJECTS], o + 7) == item && room < ROOM_TUNNEL && cost[room] < max_cost &&
            (best < 0 || cost[room] < cost[best]))
            best = room;
    }
    return best;
}

void embed_copy_message(char* to, size_t size, int id)
{
    const char* m = (const char*)fbuffer[LOADER] + readlong(fbuffer[LOADER], MESSAGE_BASE + 4*id);
    snprintf(to, size, "%s", ((unsigned char)m[0] < 0x20 && m[0]) ? m + 1 : m);
}

static int where_am_i(void)
{
    if (is_outside && rem_bitmask == readlong(fbuffer[LOADER], REMOVABLES_MASKS_START + 32) && prisoner_x < 0x300)
        return YARD;
    return is_inside ? current_room_index : OUTSIDE;
}

/* The way to a room, or to the courtyard (-1): how many doors, and the first of them */
void embed_way(int target, int32_t* doors, int32_t* dx, int32_t* dy2, int32_t* lock)
{
    int here = where_am_i(), i, n, room, last = -1, best = 1 << 28;

    *doors = *dx = *dy2 = *lock = 0;
    if (in_tunnel || target == here || (target < 0 && here == OUTSIDE))
        return;
    embed_find_doors();
    find_ways(here);
    if (target >= 0)
        last = by[target];
    else
        for (i = 0; i + 1 < nb_doors; i++)
            /* the other side of the door, which is the next one, has to be in the yard */
            if (door[i].to == OUTSIDE && door[i + 1].x > COURTYARD_MIN_X && door[i + 1].x < COURTYARD_MAX_X &&
                door[i + 1].y2 > 2*COURTYARD_MIN_Y && door[i + 1].y2 < 2*COURTYARD_MAX_Y && cost[door[i].from] + door_cost(&door[i]) < best)
            {
                best = cost[door[i].from] + door_cost(&door[i]);
                last = i;
            }
    for (n = 0; last >= 0 && n < NODES; n++)
    {
        const s_door* d = &door[last];
        ++*doors;
        *dx = d->x - prisoner_x - 8;
        *dy2 = d->y2 - prisoner_2y;
        *lock = d->lock;
        room = d->from;
        if (room == here)
            break;
        last = by[room];
    }
}

const ce_hint* ce_get_hint(void)
{
    static ce_hint h;
    const uint8_t me = current_nation;
    int here, target, room, i, n;

    memset(&h, 0, sizeof(h));
    if (ce_get_radar()->danger == 0 && !(game_state & GAME_STATE_ACTION))
        return &h;

    /* Where prisoners may be at the moment */
    for (i = 1; i <= readword(fbuffer[LOADER], authorized_ptr) + 1 && h.nb_allowed < CE_MAX_ALLOWED; i++)
    {
        int id = readword(fbuffer[LOADER], authorized_ptr + 2*i);
        if (id == 0xFFFF)
            id = readbyte(fbuffer[LOADER], AUTHORIZED_NATION_BASE + me);
        embed_copy_message(h.allowed[h.nb_allowed++], sizeof(h.allowed[0]), id);
    }
    h.item = ITEM_PAPERS;
    if (prisoner_state & STATE_IN_PRISON)
    {
        h.goal = CE_GOAL_WAIT;
        return &h;
    }
    if (in_tunnel)
    {
        h.goal = CE_GOAL_TUNNEL;
        h.has_tool = props[me][ITEM_SHOVEL] != 0;
        return &h;
    }
    if (over_prop)
    {
        h.goal = CE_GOAL_TAKE;
        h.item = over_prop_id;
        return &h;
    }
    h.has_papers = props[me][ITEM_PAPERS] != 0;
    if (h.has_papers && is_outside && rem_bitmask == readlong(fbuffer[LOADER], REMOVABLES_MASKS_START + GATE_MASK))
    {
        h.goal = CE_GOAL_RUN;
        return &h;
    }

    embed_find_doors();
    here = where_am_i();
    find_ways(here);
    target = h.has_papers ? GATE_ROOM : closest(ITEM_PAPERS, 1 << 28);
    if (target < 0 || cost[target] >= (1 << 28))
    {
        h.goal = CE_GOAL_SEARCH;
        return &h;
    }
    h.goal = h.has_papers ? CE_GOAL_ESCAPE : CE_GOAL_ITEM;

    /* Is there a door on the way that needs something first? Take the one that comes first. */
    for (room = target, n = 0; room != here && n < NODES; n++)
    {
        const s_door* d = &door[by[room]];
        if (d->lock && !props[me][d->lock])
            h.key_for = d->lock;
        room = d->from;
    }
    if (h.key_for)
    {
        int key_room = closest(h.key_for, NO_KEY);
        if (key_room >= 0)
        {
            h.goal = CE_GOAL_ITEM;
            h.item = h.key_for;
            target = key_room;
        }
    }

    if (target < ROOM_TUNNEL)
        embed_copy_message(h.room, sizeof(h.room), readbyte(fbuffer[LOADER], ROOM_DESC_BASE + target));
    for (room = target, n = 0; room != here && n < NODES; n++)
    {
        const s_door* d = &door[by[room]];
        h.doors++;
        h.outside |= d->to >= OUTSIDE;
        h.dx = d->x - prisoner_x - 8;
        h.dy2 = d->y2 - prisoner_2y;
        h.lock = d->lock;
        h.next_outside = d->to >= OUTSIDE;
        room = d->from;
    }
    h.now_outside = is_outside;
    h.has_key = h.lock && props[me][h.lock];
    return &h;
}
