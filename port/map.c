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
 *  map.c: a floor plan of the castle, and what comes next on the timetable
 *
 *  The rooms in the game data fit together: a door is at the same place in both of the rooms that it joins, and the doors
 *  to the outside have a place on the grounds. So going from door to door gives the place of every room. Floors
 *  are on top of each other, and it is up to the host to show one at a time.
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

extern uint32_t authorized_ptr, next_timed_event_ptr;
extern uint8_t  hours_digit_h, hours_digit_l, minutes_digit_h, minutes_digit_l;

static ce_map map;

const ce_map* ce_get_map(void)
{
    int i, n, first;
    bool again;

    embed_find_doors();
    if (map.rooms == 0)
    {
        map.rooms = ROOM_TUNNEL;
        for (i = 0; i < ROOM_TUNNEL; i++)
        {
            uint32_t o = readlong(fbuffer[ROOMS], CRM_OFFSETS_START + 4*i);
            if (o == 0xFFFFFFFF)
                continue;
            map.room[i].h = readword(fbuffer[ROOMS], CRM_ROOMS_START + o);
            map.room[i].w = readword(fbuffer[ROOMS], CRM_ROOMS_START + o + 2);
        }
        /* Start from the grounds, then place what is next to a room that has a place */
        for (first = 1; first >= 0; first--)
            do
            {
                again = false;
                for (n = 0; n + 1 < embed_nb_doors; n++)
                {
                    const s_door* a = &embed_door[n];
                    const s_door* b = NULL;
                    ce_map_room* r;
                    if (first && a->to < ROOM_TUNNEL)
                        continue;
                    if (a->to >= ROOM_TUNNEL)
                    {   /* its other side is always the next one */
                        if (map.room[a->from].placed)
                            continue;
                        b = &embed_door[n + 1];
                        r = &map.room[a->from];
                        r->x = (b->x - a->x)/32;
                        r->y = (b->y2 - a->y2)/32;
                    }
                    else
                    {
                        if (a->from >= ROOM_TUNNEL || !map.room[a->from].placed || map.room[a->to].placed)
                            continue;
                        for (i = 0; i < embed_nb_doors && b == NULL; i++)
                            if (embed_door[i].from == a->to && embed_door[i].to == a->from && embed_door[i].nr == a->nr)
                                b = &embed_door[i];
                        if (b == NULL)
                            continue;
                        r = &map.room[a->to];
                        r->x = map.room[a->from].x + (a->x - b->x)/32;
                        r->y = map.room[a->from].y + (a->y2 - b->y2)/32;
                    }
                    r->placed = true;
                    again = true;
                }
            } while (again);
    }
    map.doors = 0;
    for (n = 0; n < embed_nb_doors && map.doors < CE_MAX_MAP_DOORS; n++)
        if (embed_door[n].from < ROOM_TUNNEL)
        {
            const s_door* d = &embed_door[n];
            map.door[map.doors++] = (ce_map_door){ d->from, d->to >= ROOM_TUNNEL ? -1 : d->to,
                map.room[d->from].x*32 + d->x, map.room[d->from].y*32 + d->y2, d->lock };
        }
    for (i = 0; i < CE_PRISONERS; i++)
    {
        ce_map_prisoner* p = &map.prisoner[i];
        int room = guy(i).room;
        p->x = guy(i).px + 16;
        p->y2 = guy(i).p2y + 8;
        p->room = room == ROOM_OUTSIDE ? -1 : (room >= ROOM_TUNNEL || (guy(i).state & STATE_TUNNELING)) ? -2 : room;
        if (p->room >= 0)
        {
            p->x += map.room[room].x*32;
            p->y2 += map.room[room].y*32;
        }
        p->gone = p_event[i].escaped || (guy(i).state & STATE_SHOT);
    }
    return &map;
}

/* Where people can stand: one byte for each part of 8 pixels by 4 lines, 4 of them across a tile, 4 down. room -1 is outside. */
const uint8_t* ce_map_floor(int room)
{
    static uint8_t* floor_plan;
    int w, h, tx, ty, i, j;
    uint32_t o = 0;

    if (floor_plan == NULL && (floor_plan = malloc(CMP_MAP_WIDTH*CMP_MAP_HEIGHT*16)) == NULL)
        return NULL;
    if (room < 0)
    {
        w = CMP_MAP_WIDTH;
        h = CMP_MAP_HEIGHT;
    }
    else
    {
        if (room >= ROOM_TUNNEL || (o = readlong(fbuffer[ROOMS], CRM_OFFSETS_START + 4*room)) == 0xFFFFFFFF)
            return NULL;
        o += CRM_ROOMS_START;
        h = readword(fbuffer[ROOMS], o);
        w = readword(fbuffer[ROOMS], o + 2);
        o += 4;
    }
    for (ty = 0; ty < h; ty++)
        for (tx = 0; tx < w; tx++)
        {
            uint32_t tile = room < 0 ? (readlong(fbuffer[COMPRESSED_MAP], 4*(ty*w + tx)) & 0x1FF00) >> 8 :
                (uint32_t)readword(fbuffer[ROOMS], o + 2*(ty*w + tx)) >> 7;
            uint32_t mask = TILE_MASKS_START + readlong(fbuffer[LOADER], TILE_MASKS_OFFSETS + (tile << 2));
            for (i = 0; i < 4; i++)
            {
                uint32_t line = readlong(fbuffer[LOADER], mask + 16*i + 8);
                for (j = 0; j < 4; j++)
                    floor_plan[(4*ty + i)*4*w + 4*tx + j] = (line >> (27 - 8*j)) & 1;
            }
        }
    return floor_plan;
}

const char* ce_room_name(int room)
{
    static char name[64];
    name[0] = 0;
    if (room >= 0 && room < ROOM_TUNNEL)
        embed_copy_message(name, sizeof(name), readbyte(fbuffer[LOADER], ROOM_DESC_BASE + room));
    return name;
}

/*
 * The next time that prisoners have to be somewhere else
 */
static bool may_stay(uint32_t list, int p)
{
    int i, desc = guy(p).room == ROOM_OUTSIDE ? COURTYARD_MSG_ID : guy(p).room < ROOM_TUNNEL ?
        readbyte(fbuffer[LOADER], ROOM_DESC_BASE + guy(p).room) : TUNNEL_MSG_ID;
    for (i = 1; i <= readword(fbuffer[LOADER], list) + 1; i++)
    {
        int id = readword(fbuffer[LOADER], list + 2*i);
        if (id == 0xFFFF)
            id = readbyte(fbuffer[LOADER], AUTHORIZED_NATION_BASE + p);
        if (id == desc)
            return true;
    }
    return false;
}

const ce_due* ce_get_due(void)
{
    static ce_due d;
    uint32_t at = next_timed_event_ptr, list = authorized_ptr;
    int i, now = (hours_digit_h*10 + hours_digit_l)*60 + minutes_digit_h*10 + minutes_digit_l;

    memset(&d, 0, sizeof(d));
    if (!embed_playing())
        return &d;
    for (i = 0; i < 64; i++)
    {
        uint16_t hour = readword(fbuffer[LOADER], at), event;
        uint32_t next;
        if (hour & 0x8000)
        {
            at = TIMED_EVENTS_BASE;
            continue;
        }
        event = readword(fbuffer[LOADER], at + 6);
        if (event == TIMED_EVENT_PALETTE)
        {
            at += 10;
            continue;
        }
        next = readlong(fbuffer[LOADER], AUTHORIZED_BASE + 4*event);
        if (next != list && (event == TIMED_EVENT_ROLLCALL_CHECK || event == 3 || event == 6))
        {   /* the others allow more than before */
            d.kind = event == TIMED_EVENT_ROLLCALL_CHECK ? CE_DUE_ROLL_CALL : CE_DUE_QUARTERS;
            d.minutes = (hour*60 + readword(fbuffer[LOADER], at + 2)*10 + readword(fbuffer[LOADER], at + 4) - now + 1440) % 1440;
            for (i = 0; i < CE_PRISONERS; i++)
                if (!p_event[i].escaped && !(guy(i).state & (STATE_SHOT|STATE_IN_PRISON)) &&
                    !(d.kind == CE_DUE_ROLL_CALL ? guy(i).room == ROOM_OUTSIDE : may_stay(next, i)))
                    d.missing |= 1 << i;
            if (d.missing & (1 << current_nation))
                embed_way(d.kind == CE_DUE_ROLL_CALL ? -1 : readword(fbuffer[LOADER], INITIAL_POSITION_BASE + 10*current_nation + 4),
                    &d.doors, &d.dx, &d.dy2, &d.lock);
            break;
        }
        list = next;
        at += 8;
    }
    return &d;
}
