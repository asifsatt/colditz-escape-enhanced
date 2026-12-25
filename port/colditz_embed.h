/*
 *  Colditz Escape - Rewritten Engine for "Escape From Colditz"
 *  Embedded/iOS port layer, derived from work copyright (C) 2008-2025 Aperture Software
 *
 *  This program is free software; you can redistribute it and/or modify
 *  it under the terms of the GNU General Public License as published by
 *  the Free Software Foundation; either version 3 of the License, or
 *  (at your option) any later version. See docs/licenses/GPL/LICENSE.txt.
 *  It comes with ABSOLUTELY NO WARRANTY.
 *
 *  colditz_embed.h: the interface between the game engine and a host application
 */
#pragma once
#include <stdint.h>
#include <stdbool.h>
#include <stddef.h>

#ifdef __cplusplus
extern "C" {
#endif

/* Everything except ce_audio_render() must be called from one thread. */

#define CE_WIDTH        480
#define CE_HEIGHT       272
#define CE_SAMPLE_RATE  44100
#define CE_PRISONERS    4

typedef enum {
    CE_PHASE_TITLE,         /* title pictures */
    CE_PHASE_PLAYING,
    CE_PHASE_PICTURE,       /* event picture, or fading in or out of one */
    CE_PHASE_PAUSED,        /* four way split view */
    CE_PHASE_MENU,
    CE_PHASE_ENDED          /* game over or everybody escaped */
} ce_phase;

typedef enum {
    CE_BUTTON_ACTION,
    CE_BUTTON_CANCEL,
    CE_BUTTON_MENU,
    CE_BUTTON_PAUSE,
    CE_BUTTON_RUN,
    CE_BUTTON_SLEEP,
    CE_BUTTON_STOOGE,
    CE_BUTTON_PICK_UP,      /* also "up" in menus */
    CE_BUTTON_DROP,         /* also "down" in menus */
    CE_BUTTON_ITEM_PREV,
    CE_BUTTON_ITEM_NEXT,
    CE_BUTTON_PRISONER_PREV,
    CE_BUTTON_PRISONER_NEXT,
    CE_BUTTON_PRISONER_1,
    CE_BUTTON_PRISONER_2,
    CE_BUTTON_PRISONER_3,
    CE_BUTTON_PRISONER_4,
    CE_BUTTON_COUNT
} ce_button;

typedef struct {
    ce_phase phase;
    int      prisoner;              /* 0 to 3: British, French, American, Polish */
    int      face[CE_PRISONERS];    /* sprite to show for each prisoner */
    bool     pursued[CE_PRISONERS];
    bool     shot[CE_PRISONERS];
    bool     in_solitary[CE_PRISONERS];
    bool     escaped[CE_PRISONERS];
    int      item;                  /* selected item, 0 for none */
    int      item_sprite;
    int      item_count;
    bool     can_pick_up;
    bool     can_sleep;             /* in own quarters, or already in bed */
    bool     sleeping;
    bool     running;
    bool     crawling;
    bool     stooging;
} ce_status;

typedef enum {
    CE_SCALE_SHARP,
    CE_SCALE_SMOOTH,
    CE_SCALE_5XBR
} ce_scale;

/* data_dir holds the game files (read only), user_dir the settings and saves.
 * seed feeds the random number generator. Returns false on error, see ce_error(). */
bool ce_init(const char* data_dir, const char* user_dir, uint32_t seed);
const char* ce_error(void);         /* NULL if all is well */

/* Advance by elapsed real time. Returns true if there is a new picture. */
bool ce_advance(double seconds);
const uint32_t* ce_frame(void);     /* CE_WIDTH*CE_HEIGHT pixels, R,G,B,A bytes */

/* Input. Stick axes go from -1 to 1, with y pointing down. */
void ce_set_stick(float x, float y);
void ce_set_button(ce_button button, bool down);
void ce_release_all(void);
void ce_tap(float x, float y);      /* in game pixels */

void ce_get_status(ce_status* status);
bool ce_copy_sprite(int sprite, uint32_t* pixels, size_t max_pixels, int* w, int* h);

/* Title screen and suspend/resume */
void ce_new_game(void);
bool ce_can_continue(void);
bool ce_continue(void);
bool ce_autosave(void);

/*
 * What a front end needs to draw the castle at a higher resolution than ce_frame(). Positions are in castle pixels,
 * vertical ones in halves. There is one scene per step: the previous one is kept, so that motion can be interpolated.
 */
#define CE_MAX_ITEMS    128
#define CE_LIGHT        0x7F
#define CE_ATTACHED     0x80
typedef struct {
    int32_t sprite;
    int32_t who;                    /* 0: part of the castle, else person + 1, CE_LIGHT, or CE_ATTACHED + person + 1 */
    int32_t x, y2;                  /* where the sprite stands: it goes from x + x_offset up to y2/2 - height */
    int32_t x_offset, direction;
} ce_item;
typedef struct {
    int32_t room, prisoner, camera_x, camera_y2;
    int32_t world_x, world_y;       /* position of the castle's origin in ce_world() */
    int32_t outside, tunnel;
    int32_t items;
    ce_item item[CE_MAX_ITEMS];     /* from back to front */
} ce_scene;
const ce_scene* ce_get_scene(int previous);
float ce_scene_progress(void);      /* 0 to 1, from the previous scene to the current one */
bool ce_scene_shown(void);
float ce_fade(void);
int ce_picture(void);               /* which story picture fills the screen, or -1 */
const uint32_t* ce_world(void);     /* the castle without people, WORLD_WIDTH*WORLD_HEIGHT (see softgl.h) */
const uint32_t* ce_world_cells(void); /* which tile each of those pixels comes from (see softgl.h) */
const uint32_t* ce_tiles_cells(void); /* the same, without the furniture and doors that are drawn on top */
const uint32_t* ce_cell_pixels(int cell); /* the 32x16 pixels of a tile, with the current palette */
uint32_t ce_cell_mean(int cell);    /* average colour of a tile, with the current palette */
void ce_set_scale_mode(int mode);
const uint32_t* ce_menu_layer(void);
int ce_palette(void);               /* sprites have to be copied again when it changes */
typedef struct { int32_t hours, minutes, fatigue; char message[64]; } ce_panel;     /* fatigue in % */
const ce_panel* ce_get_panel(void);

/* What is behind the closest locked door within reach of the current prisoner */
typedef struct {
    int32_t lock;                   /* what opens it: 1 lock-pick, 2 key one, 3 key two. 0 if there is no such door */
    int32_t outside;                /* it leads out of the building, so there is no room to look into */
    int32_t items[16];              /* how many of each item are in there, by item number */
    char    room[64];
} ce_door;
const ce_door* ce_peek(void);

/*
 * Guards nearby, relative to the current prisoner. Vertical distances are in half pixels, so that one unit is as
 * long on the ground in both directions. A guard in the same room notices somebody within CE_SIGHT_X and
 * CE_SIGHT_Y2, and acts on it if the area is restricted.
 */
#define CE_SIGHT_X      144
#define CE_SIGHT_Y2     160
#define CE_RADAR_RANGE  400
#define CE_MAX_BLIPS    64
enum { CE_BLIP_GUARD, CE_BLIP_FOOLED /* has accepted a pass */, CE_BLIP_CHASING, CE_BLIP_NEXT_ROOM /* behind that door */ };
enum { CE_DANGER_NONE, CE_DANGER_RESTRICTED, CE_DANGER_NEXT_ROOM, CE_DANGER_GUARD, CE_DANGER_CHASED, CE_DANGER_AIMING };
typedef struct { int32_t kind, dx, dy2; } ce_blip;
typedef struct {
    int32_t danger, restricted, blips;
    ce_blip blip[CE_MAX_BLIPS];
} ce_radar;
const ce_radar* ce_get_radar(void);

/* What to do next, for the current prisoner. See hint.c. */
#define CE_MAX_ALLOWED  8
enum { CE_GOAL_NONE, CE_GOAL_WAIT /* in solitary */, CE_GOAL_TUNNEL, CE_GOAL_TAKE, CE_GOAL_ITEM, CE_GOAL_ESCAPE,
       CE_GOAL_RUN /* already outside of the walls */, CE_GOAL_SEARCH /* no known way */ };
typedef struct {
    int32_t goal, item;             /* the item to get */
    int32_t doors;                  /* how many doors to go through, 0 if the target is in this room */
    int32_t dx, dy2, lock, has_key; /* the first of them: distance, and what it needs */
    int32_t next_outside, now_outside, outside;     /* that door leads outside; we are; part of the way is */
    int32_t key_for;                /* a door further on needs this item (1 to 3) */
    int32_t has_papers, has_tool;
    int32_t nb_allowed;
    char    room[64], allowed[CE_MAX_ALLOWED][64];
} ce_hint;
const ce_hint* ce_get_hint(void);

/* Walk to a place in the castle, or through a door there. The stick takes over. Returns false if there is no way. */
bool ce_walk(int x, int y2);
void ce_walk_stop(void);
typedef struct { int32_t walking, x, y2, door; } ce_walk_state;
const ce_walk_state* ce_get_walk(void);

/* Floor plan. Rooms are placed in tiles of 32 by 32 units (a unit is a pixel, or half a pixel vertically), on the
 * grounds of the castle. A door has a place in both of its rooms. */
#define CE_MAX_MAP_ROOMS 0x203
#define CE_MAX_MAP_DOORS 1300
typedef struct { int32_t placed, x, y, w, h; } ce_map_room;
typedef struct { int32_t from, to /* -1: outside */, x, y2, lock; } ce_map_door;
typedef struct { int32_t room /* -1: outside, -2: tunnel */, x, y2, gone; } ce_map_prisoner;
typedef struct {
    int32_t rooms, doors;
    ce_map_prisoner prisoner[CE_PRISONERS];
    ce_map_room room[CE_MAX_MAP_ROOMS];
    ce_map_door door[CE_MAX_MAP_DOORS];
} ce_map;
const ce_map* ce_get_map(void);
const uint8_t* ce_map_floor(int room);
const char* ce_room_name(int room);

/* The next time that prisoners have to go somewhere */
enum { CE_DUE_NOTHING, CE_DUE_ROLL_CALL, CE_DUE_QUARTERS };
typedef struct {
    int32_t kind, minutes;
    int32_t missing;                /* a bit for each prisoner who is at the wrong place for that */
    int32_t doors, dx, dy2, lock;   /* the way there for the current prisoner, see ce_hint */
} ce_due;
const ce_due* ce_get_due(void);

/* Go back to how things were about 30 seconds ago. ce_can_rewind() returns how many seconds it would be, or 0. */
int  ce_can_rewind(void);
bool ce_rewind(void);
bool ce_bad_news(void);            /* a picture says that somebody was caught or shot */

/* Guards who run after somebody are slower, and take longer to shoot, when it is easy */
enum { CE_EASY, CE_NORMAL, CE_EXPERT };
void ce_set_difficulty(int difficulty);
int  ce_games_started(void);        /* changes with every new game */

/* Options picked in the game menu */
ce_scale ce_scale_mode(void);
bool ce_haptics_enabled(void);

/* Audio thread: interleaved stereo at CE_SAMPLE_RATE */
void ce_audio_render(int16_t* out, unsigned int frames);

#ifdef __cplusplus
}
#endif
