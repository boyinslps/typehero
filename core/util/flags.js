/* 旗標的函式版：預設值在 config/flags.js，這裡只決定「現在開不開」。測試覆寫由 config 的 override() 讀（只在 localhost），
   所以這個檔本身不碰 window；core 裡其他檔要問旗標一律從這裡拿。 */
import { BOARD_ROT, ELITE_ON, flag, LV_GATE, OPEN_STAGES, override, SAVE_DELKEYS, SIDE_ON, DIFFICULTY_ON } from '../../config/flags.js';
import { NW_V2_PARAMS } from '../../data/balance.js';

/**
 * @returns {string[]}
 */
export const openStages = () => override('__NW_STAGES__') || OPEN_STAGES;
/**
 * @param {string|number} s
 * @returns {boolean}
 */
export const stageOpen = s => openStages().includes(String(s));

/**
 * @returns {boolean}
 */
export const lvGateOn = () => flag('__NW_LVGATE__', LV_GATE);

/* 參數在 data/balance.js；on 要查旗標，所以在這裡補上 */
export const NW_V2 = { ...NW_V2_PARAMS, get on() { return v2On(); } };
export const v2On = () => flag('__NW_V2__', stageOpen('2b'));

export const sideOn = () => flag('__NW_SIDE__', SIDE_ON);
export const eliteOn = () => flag('__NW_ELITE__', ELITE_ON);

export const boardRotOn = () => flag('__BOARD_ROT__', BOARD_ROT);

/**
 * 存檔刪鍵 diff（svc/save.js）要不要開。
 * @returns {boolean}
 */
export const saveDelKeysOn = () => flag('__NW_DELKEYS__', SAVE_DELKEYS); export const difficultyOn = () => flag('__NW_DIFFICULTY__', DIFFICULTY_ON);
