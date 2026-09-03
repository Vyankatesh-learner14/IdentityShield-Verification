import type { Server } from 'socket.io';
let io: Server | undefined;
export function initSocket(server: Server){io=server;}
export function emitEvent(event:string,payload:{id:string;type:string;timestamp:string;[key:string]:unknown}){io?.to('authenticated').emit(event,payload);}
export function getIO(){return io;}
