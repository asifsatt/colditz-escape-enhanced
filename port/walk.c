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
 *  walk.c: finds the way to a place in the same room, or through one of its doors, and walks there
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

extern uint16_t room_x, room_y;
extern uint32_t offset;
extern bool     is_fire_pressed;

#define REACH       400                 /* how far to look, from the prisoner */
#define SIZE        (2*REACH + 1)
#define EDGE        8
#define CACHE       (SIZE + 2*EDGE)
#define MAX_HEAP    300000
#define MAX_VISITS  90000
#define MAX_PATH    4000
#define STEP_COST   10
#define TURN_COST   15
#define MAX_WAIT    120                 /* steps to wait for a guard in the way */
#define MAX_PUSH    300                 /* steps to stand at a locked door, so that there is time to tap Use */
#define NO_DOOR     (-1)

bool embed_probing;
static const int8_t DX[8] = { 1, 1, 0, -1, -1, -1, 0, 1 }, DY[8] = { 0, 1, 1, 1, 0, -1, -1, -1 };

typedef struct { int32_t f, at; } s_open;
static s_open   heap[MAX_HEAP];
static int      heap_size;
static int32_t  cost[SIZE*SIZE];        /* 0: not seen yet */
static uint8_t  came[SIZE*SIZE];        /* direction of the step to here, + 0x80 when done */
static uint8_t  ground[CACHE*CACHE];    /* 0: unknown, 1: free, 2: blocked, 3 and up: door */
static uint8_t  path[MAX_PATH];
static int      path_length, path_at, waited, plans;
static int      start_x, start_y2;      /* prisoner's position when the path was made */
static int      next_x, next_y2;        /* where the step at path_at starts */
static int      goal_x, goal_y2, goal_door, walk_room, walk_nation, walk_speed;
static bool     walking;

static void push(int f, int at)
{
    int i = heap_size;
    if (heap_size >= MAX_HEAP)
        return;
    heap_size++;
    for (; i > 0 && heap[(i - 1)/2].f > f; i = (i - 1)/2)
        heap[i] = heap[(i - 1)/2];
    heap[i] = (s_open){ f, at };
}

static int pop(void)
{
    int at = heap[0].at, i = 0, c;
    s_open last = heap[--heap_size];
    for (; (c = 2*i + 1) < heap_size; i = c)
    {
        if (c + 1 < heap_size && heap[c + 1].f < heap[c].f)
            c++;
        if (heap[c].f >= last.f)
            break;
        heap[i] = heap[c];
    }
    heap[i] = last;
    return at;
}

/* What check_footprint() says about a step, without its side effects: 1 free, 2 blocked, 3 + number of the door */
static int look(int x, int y2, int d, int speed)
{
    /* it looks two steps ahead vertically */
    int cx = x + DX[d]*speed - start_x + REACH + EDGE, cy = y2 + 2*DY[d]*speed - start_y2 + REACH + EDGE;
    uint8_t* g;
    if (cx < 0 || cy < 0 || cx >= CACHE || cy >= CACHE)
        return 2;
    g = &ground[cy*CACHE + cx];
    if (*g == 0)
    {
        int16_t r;
        prisoner_x = (int16_t)x;
        prisoner_2y = (int16_t)y2;
        r = check_footprint((int16_t)(DX[d]*speed), (int16_t)(DY[d]*speed));
        *g = (r == -1) ? 1 : (r >= 0x100) ? (uint8_t)(3 + ((r - 0x100 - 1) & 0x1F)) : 2;
    }
    return *g;
}

static int away(int x, int y2)
{
    int a = abs(x - goal_x), b = abs(y2 - goal_y2);
    return a > b ? a : b;
}

static bool make_path(void)
{
    const int speed = prisoner_speed;
    int visits = 0, best, best_away, end = -1, at, d, n, last = -1;

    start_x = prisoner_x;
    start_y2 = prisoner_2y;
    memset(cost, 0, sizeof(cost));
    memset(came, 0, sizeof(came));
    memset(ground, 0, sizeof(ground));
    heap_size = 0;
    path_length = path_at = waited = 0;
    best = at = REACH*SIZE + REACH;
    best_away = away(start_x, start_y2);
    cost[at] = 1;
    came[at] = 8;
    push(best_away*STEP_COST/speed, at);

    embed_probing = true;
    while (heap_size > 0 && end < 0 && visits < MAX_VISITS)
    {
        int x, y2, c;
        at = pop();
        if (came[at] & 0x80)
            continue;
        came[at] |= 0x80;
        visits++;
        x = at % SIZE - REACH + start_x;
        y2 = at / SIZE - REACH + start_y2;
        if (away(x, y2) < best_away)
        {
            best_away = away(x, y2);
            best = at;
        }
        if (goal_door == NO_DOOR && best_away < speed)
            break;
        for (d = 0; d < 8; d++)
        {
            int nx = x + DX[d]*speed, ny = y2 + DY[d]*speed, to, g = look(x, y2, d, speed);
            if (g >= 3 && g - 3 == goal_door)
            {
                end = at;
                last = d;
                break;
            }
            if (g != 1 || abs(nx - start_x) > REACH || abs(ny - start_y2) > REACH)
                continue;
            to = (ny - start_y2 + REACH)*SIZE + nx - start_x + REACH;
            c = cost[at] + STEP_COST + (((came[at] & 0xF) != d && (came[at] & 0xF) != 8) ? TURN_COST : 0);
            if ((came[to] & 0x80) || (cost[to] && cost[to] <= c))
                continue;
            cost[to] = c;
            came[to] = (uint8_t)d;
            push(c + away(nx, ny)*STEP_COST/speed, to);
        }
    }
    embed_probing = false;
    prisoner_x = (int16_t)start_x;
    prisoner_2y = (int16_t)start_y2;

    if (end < 0)
    {   /* as close as we can get */
        goal_door = NO_DOOR;
        end = best;
    }
    for (at = end, n = 0; (came[at] & 0xF) != 8; n++)
    {
        d = came[at] & 0xF;
        at -= DY[d]*speed*SIZE + DX[d]*speed;
    }
    if (n + 1 >= MAX_PATH)
        return false;
    path_length = n;
    for (at = end; n > 0; n--)
    {
        d = came[at] & 0xF;
        path[n - 1] = (uint8_t)d;
        at -= DY[d]*speed*SIZE + DX[d]*speed;
    }
    if (last >= 0)
        path[path_length++] = (uint8_t)last;
    next_x = start_x;
    next_y2 = start_y2;
    walk_speed = speed;
    return path_length > 0;
}

/* The door that is drawn at a place, or NO_DOOR. Doors are taller than the tile that they stand on. */
static int door_at(int x, int y2, int* door_x, int* door_y2)
{
    int tx, ty, i, best = 1 << 30, nr = NO_DOOR;
    set_room_xy(current_room_index);
    for (ty = y2/32 - 1; ty <= y2/32 + 4; ty++)
        for (tx = x/32 - 1; tx <= x/32 + 1; tx++)
        {
            int dx = x - (32*tx + 16), dy = y2 - (32*ty + 16), distance;
            if (tx < 0 || ty < 0 || tx >= room_x || ty >= room_y || abs(dx) > 22 || dy > 14 || dy < -96)
                continue;
            for (i = 0; i < NB_EXITS; i++)
                if (readword(fbuffer[LOADER], EXIT_TILES_LIST + 2*i) == readtile(tx, ty))
                    break;
            if (i == NB_EXITS || (is_inside && !(readexit(tx, ty) & 0xF)))
                continue;
            distance = 4*dx*dx + dy*dy;
            if (distance < best)
            {
                best = distance;
                nr = (int)readexit(tx, ty);
                *door_x = 32*tx + 16;
                *door_y2 = 32*ty + 16;
            }
        }
    return nr;
}

bool ce_walk(int x, int y2)
{
    int dx, dy;
    ce_walk_stop();
    if (!embed_playing() || (prisoner_state & (MOTION_DISALLOWED|STATE_ANIMATED)))
        return false;
    goal_door = in_tunnel ? NO_DOOR : door_at(x, y2, &dx, &dy);
    if (goal_door != NO_DOOR)
    {
        x = dx;
        y2 = dy;
    }
    /* from where the feet go to the engine's position */
    goal_x = x - 16;
    goal_y2 = y2 - 8;
    walk_room = current_room_index;
    walk_nation = current_nation;
    plans = 0;
    walking = make_path();
    return walking;
}

void ce_walk_stop(void)
{
    if (walking)
        embed_steer(0, 0);
    walking = false;
}

const ce_walk_state* ce_get_walk(void)
{
    static ce_walk_state s;
    s.walking = walking;
    s.x = goal_x + 16;
    s.y2 = goal_y2 + 8;
    s.door = goal_door != NO_DOOR;
    return &s;
}

/* Called before every step of the engine */
void embed_walk(void)
{
    int d;
    if (!walking)
        return;
    if (!embed_playing() || current_room_index != walk_room || current_nation != walk_nation || (prisoner_state & MOTION_DISALLOWED))
    {
        ce_walk_stop();
        return;
    }
    if (path_at < path_length)
    {   /* did we make the last step? */
        d = path[path_at];
        if (prisoner_x == next_x + DX[d]*walk_speed && prisoner_2y == next_y2 + DY[d]*walk_speed)
        {
            next_x = prisoner_x;
            next_y2 = prisoner_2y;
            path_at++;
            waited = 0;
        }
    }
    if (path_at >= path_length)
    {
        ce_walk_stop();
        return;
    }
    if (prisoner_speed != walk_speed || prisoner_x != next_x || prisoner_2y != next_y2)
    {   /* somebody started to run, or got tired */
        if (++plans > 8 || !make_path())
        {
            ce_walk_stop();
            return;
        }
    }
    if (++waited > ((goal_door != NO_DOOR && path_at == path_length - 1) ? MAX_PUSH : MAX_WAIT))
    {
        ce_walk_stop();
        return;
    }
    embed_steer(DX[path[path_at]], DY[path[path_at]]);
}
