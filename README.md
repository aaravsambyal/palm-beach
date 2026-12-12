# Palm Shift

Unzip the download and open **Palm Shift.html** in a modern browser with WebGL 2 enabled. The single HTML file contains all the models, fonts, music synthesis, and game code. It can be used offline. Hardware acceleration is strongly recommended.

## Driving around Palm Bay

Start on Ocean Drive and press **E** next to the pink coupe. Follow the gold marker to the marina. Keep moving until the patrol gives up, then turn inland toward Bay Garage. A nighttime fare and a trip to the shore follow. You can leave the route to explore at any time. Progress and earnings last until the page closes or reloads.

| Action | Keys |
| --- | --- |
| Walk, steer, accelerate, brake or reverse | WASD or arrows |
| Look around | Drag |
| Sprint | Shift |
| Jump on foot or drift while driving | Space |
| Enter or leave a stopped vehicle | E |
| Follow, wide and free camera | C |
| Fly up or down in free camera | Space or Ctrl |
| Weather and time | T |
| Toggle sound | M |
| Restart the route | R |
| Pause, settings and optional Palm FM music | Esc or P |

On touch screens, use the left stick and the right buttons. Drag the open scene to look around. The contextual button enters or exits a vehicle.

## Development

The source folder includes a prebuilt version in public. From source run `python3 -m http.server 3000 --directory public` and visit http://localhost:3000. For editing, use Node 22 or newer, npm, and Python 3. Run `npm ci`, then `npm run build` to rebundle game.js and scenery.js. Run `npm run models` to regenerate all 35 original GLB files with Three.js. Run `npm run package` to regenerate the models, game, offline file, and source archive together.

The models use named material slots. The runtime adds reflective paint, window and storefront textures, license plates, signs, and lighting. Pedestrians use animated joint hierarchies. The water and wet pavement use a reflected view of the scene. Vehicle handling, traffic, crowds and the patrol use simplified arcade physics. Buildings are exterior scenery.

Three.js is included under its MIT license. Font licenses are included with the local fonts.
