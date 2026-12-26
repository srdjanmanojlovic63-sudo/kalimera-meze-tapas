/** All rekvisita utomhus på ett ställe: staden (props_out), hamn, torg och park (props_hamn), byarna (props_by) och gatans små saker (props_gata). */
import { BY } from './props_by.ts';
import { GATA } from './props_gata.ts';
import { KAJ } from './props_kaj.ts';
import { HAMN } from './props_hamn.ts';
import { OUT, type PropFn } from './props_out.ts';
import { SKEPP } from './props_skepp.ts';
import { SKOG } from './props_skog.ts';
import { KRAN } from './props_kran.ts';
import { STAD } from './props_stad.ts';
import { STATY } from './props_staty.ts';
import { STORT } from './props_stort.ts';
import { TAK } from './props_tak.ts';
import { TAKLIV } from './props_takliv.ts';

export const OUTSIDE: Record<string, PropFn> = { ...OUT, ...HAMN, ...BY, ...STORT, ...SKEPP, ...KRAN, ...STATY, ...STAD, ...SKOG, ...GATA, ...KAJ, ...TAK, ...TAKLIV };
