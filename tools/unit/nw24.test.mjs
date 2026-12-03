import { wrapLegacy } from './_tap-wrap.mjs';
/* 純 node 的 nw24：原檔留在 browser-test（run-tests.sh 用），這裡包成 node:test 讓 npm run unit 也跑 */
wrapLegacy('nw24', 'tools/browser-test/nw24.test.js');
