// Also the engine's multi-room test.
export default async d=>{
 await d.openDM();await d.dm('bump');d.check('room 1 state changes',(await d.state()).n===1);
 await d.tap('next');await d.sleep(4500);d.check('players can move to room 2',await d.ev(`room.id==='mech'`));await d.shot('02-mechanisms');
 await d.dm('bump');await d.dm('bump');await d.dm('reset');d.check('resetting room 2 leaves room 1 alone',await d.ev(`ALL.rooms.mech.n===0&&ALL.rooms.props.n===1`));
 await d.reload();d.check('refresh returns to the same room',await d.ev(`room.id==='mech'`));
 await d.openDM();await d.dm('room:0');await d.sleep(4500);d.check('DM can switch rooms',await d.ev(`room.id==='props'&&S.n===1`));
 await d.dm('room:1');await d.sleep(4500);await d.dm('resetall');await d.dm('resetall:yes');await d.sleep(4500);d.check('whole-dungeon reset',await d.ev(`room.id==='props'&&ALL.rooms.props.n===0`));
};
