import { setDefaultResultOrder } from 'node:dns';
import { setDefaultAutoSelectFamily } from 'node:net';

setDefaultAutoSelectFamily(false);
setDefaultResultOrder('ipv4first');
