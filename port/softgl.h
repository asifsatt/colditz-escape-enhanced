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
 *  softgl.h: access to the software framebuffer
 */
#pragma once
#include <stdint.h>

#define SOFTGL_WIDTH  480
#define SOFTGL_HEIGHT 272

/* The HD front end draws characters itself, so it needs the castle without them, and more of it than fits the
 * original screen. World pixels are at screen position + WORLD_X/WORLD_Y. */
#define WORLD_WIDTH   640
#define WORLD_HEIGHT  360
#define WORLD_X       80
#define WORLD_Y       44

#define SOFTGL_FRAME  1     /* the original 480x272 picture, always complete */
#define SOFTGL_WORLD  2     /* tiles and fixed overlays, without fading */
#define SOFTGL_MENU   4     /* menu text on a transparent background */

const uint32_t* softgl_frame(void);
const uint32_t* softgl_world(void);
const uint32_t* softgl_world_cells(void); /* what each pixel of the world comes from: 1 + 512*tile + pixel, or 0 when it's not a tile */
const uint32_t* softgl_tiles_cells(void);         /* the same, without the furniture and doors that are drawn on top */
const uint32_t* softgl_pixels(unsigned texture);   /* a texture's own pixels, or NULL */
uint32_t softgl_mean(unsigned texture);  /* average colour */
const uint32_t* softgl_menu(void);
void softgl_targets(int targets);       /* what the next drawing calls go to */
void softgl_clear(int target);
