# Testing

A passing run records which bundled HTML and browser tests passed. The release script checks the current bundle against that record before freezing a copy. Run the browser test again after editing source, bundled assets or tests. Declare secret phrases for scenes that contain private information.

`node scripts/test.mjs <dungeon-folder>` builds, opens a real browser, runs the standard checks, then your `test.mjs`.

Standard checks: the page opens straight onto the map; the DM button sits bottom left and opens the DM window; nothing is fetched from the internet; grid toggle; wheel zoom at the pointer, hover while zoomed, right-drag pan, `0` fits again; fullscreen button; DM fit and grid change the player screen at once; no zoom, pan or screen-size controls in the DM window; a single room shows no floor or room buttons; the DM window opens; secrets are all in the DM window and none on the player page; reset gives the starting state; state survives a refresh; 40+ fps on a real graphics card; no console errors or warnings.

## Your test.mjs
```js
export default async d=>{
 await d.tap('valve0');                                 // real mouse click on the hits() object with that id
 await d.drag('pillar2',-180,0);                        // press, move, release
 d.check('valve turned',(await d.state()).turns[0]===1);
 await d.sleep(1500); await d.shot('02-after-turn');    // saved to <temp>/bdb-shots/<dungeon>/
};
```
| Call | Does |
|---|---|
| `tap(id)`, `tapAt(x,y)`, `drag(id,dx,dy)`, `key('g',shift)` | real input, in world units |
| `wheel(x,y,deltaY)`, `rightDrag(x,y,dx,dy)` | real wheel and right-button drag, in window pixels |
| `state()`, `stateOf(id)` | copy of `S`, or of any room's state on any floor |
| `ev('js')` | runs code in the page; every engine and dungeon name is visible |
| `check(name,ok,info)` | records a result |
| `shot(name)`, `dmShot(name)` | screenshots |
| `openDM()`, then `dm('command:args')` | clicks the real DM button |
| `playerText()`, `dmText()` | visible text |
| `reload()` | refreshes and re-enters; the DM window closes |
| `restartBrowser()` | closes the whole browser as a person would, starts it again on the same profile and reopens the dungeon: proves the save survives |
| `open(file)` | opens another built dungeon in the same browser (same storage); `open()` returns to this one |
| `sleep(ms)` | waits |

## Always cover
1. The solution, played with real input.
2. Each distinct kind of failure, and the tempting shortcut.
3. Edge cases: dragging past the end, clicking during an animation.
4. Reset during an animation or pending result. Wait, then check that nothing fires late.
5. Every DM override that matters, and that players see no numbers.
6. Refresh in the middle and after solving (`enter()` is the usual culprit).
7. Every combination, when practical:
```js
const wins=await d.ev(`(()=>{const keep=S;let n=0;for(let i=0;i<64;i++){S={turns:[i&3,i>>2&3,i>>4&3]};if(won())n++}S=keep;return n})()`);
d.check('only the intended solution works',wins===1,wins);
```
8. With fog: only revealed rooms are visible (`visibleAt`), closed doors block (`clearLine`), opening a door reveals the room beyond and a concealed room stays concealed with its door open, Reveal/Conceal from the DM, and an unfound secret door draws nothing and has no hit. With several rooms on a floor: the Entire Map (read its canvas `#ovc` in the DM window) shows concealed rooms' artwork, tells revealed from concealed, toggles a room on click, and leaves `view` untouched.
9. With sky: both times of day, lamps out of doors out by day and lit at night, sunlight indoors only through openings (read `SKY.c`), and brightness from the lit frame (`gl.readPixels`), not the page. Each weather: rain and snow out of doors and not inside (draw the weather layer alone), wetness and snow cover, a lightning flash (poll frames for its peak), the choice kept after `restartBrowser()`.
10. Screenshots of the start, mid-action, failure, a clue, solved, and the DM window. Let animations peak or settle before each.

The test browser is headless at 1920 x 1080. It cannot confirm two physical monitors, pop-up blocking or real fullscreen; say so when delivering.

## After changing the engine or library
- `node scripts/regression.mjs` compares the painted map, sprites and lit frame with the untouched original.
- `node scripts/all.mjs` runs that plus every example. Allow a few minutes.

## Cleanup
Tests leave nothing in dungeon or skill folders except the dungeon's own built page. Screenshots go to `<temp>/bdb-shots/<dungeon>/` and are replaced on every run. Test browsers delete their profile on close; any left by a crashed run are removed an hour later by the next run. `all.mjs`, `regression.mjs` and `gallery.mjs` remove the pages they build.
