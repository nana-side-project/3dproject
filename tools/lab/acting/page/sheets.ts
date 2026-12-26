// The confusion sheet (DESIGN.md 6.2): every state of one resident as a black shape on one page, mixed and numbered. Someone who
// has read nothing names each; pairs that are taken for each other are drawn again. Which film, at which second, and what it is.
import type { Id } from '../../../../src/robots/acting/types';
export type Row = [film: string, second: number, means: string];
export const SHEETS: Record<Id, Row[]> = {
  dot: [
    ['dot:walk', 2.6, 'walking'], ['dot:gather', 3.9, 'taking a log off the ground'], ['dot:gather', 7.4, 'carrying a log'], ['dot:craft', 14, 'planing at a bench'], ['dot:chop', 8, 'felling with an axe'], ['dot:till', 8, 'hoeing the ground'],
    ['beam-ordinary', 5.6, 'pushing a beam up with a fork'], ['think-new', 6.5, 'thinking'], ['think-failed', 3.4, 'it did not work: looks for what is next'], ['beam-confirmed', 9.9, 'it worked: the nod'],
  ],
  lantern: [
    ['lantern:sign-idle-@3', 3, 'standing, awake'], ['lantern:sign-walk-@2.2', 2.2, 'walking'], ['lantern:sign-carry-@2.2', 2.2, 'carrying'], ['lantern:sign-looks-closely-@2.6', 2.6, 'looking closely at something low'], ['lantern:sign-probe-@1.5', 1.5, 'trying the ground with a foot'],
    ['lantern:sign-milestone-@2.6', 2.6, 'it worked'], ['lantern:sign-gone-@2.6', 2.6, 'it did not work'], ['lantern:sign-alarm-@2.6', 2.6, 'alarm: tall, looking'], ['lantern:sign-stars-@6', 6, 'sits and looks up'], ['lantern:sign-asleep-@6', 6, 'asleep'], ['lantern:sign-sits-working-@8', 8, 'sits working with its fore feet'],
    ['lantern:sign-low-charge-@5', 5, 'low on charge'], ['lantern:sign-storm-@4', 4, 'braced against wind'], ['lantern:sign-asks-@1.9', 1.9, 'asking'], ['lantern:sign-refuses-@1.5', 1.5, 'refusing'], ['lantern:sign-tells-where-@2', 2, 'telling where'],
  ],
  rakko: [
    ['rakko:walk', 3, 'walking on all fours'], ['rakko:gather', 7.4, 'carrying a branch upright'], ['rakko:collect', 3.6, 'taking something off the ground'], ['rakko:swim', 6, 'swimming'], ['rakko:swim-loaded', 16, 'swimming on its back with a thing'], ['rakko:eat-urchin', 12, 'eating, afloat'], ['rakko:groom', 12, 'cleaning its fur'],
    ['rakko:shiver', 10, 'chilled'], ['rakko:sleep', 5, 'asleep'], ['rakko:ponder', 5, 'thinking, afloat'], ['rakko:thinking', 2.5, 'thinking, ashore'], ['rakko:empty', 1.8, 'came up with nothing'], ['rakko:weak', 3, 'worn out by the dive'], ['rakko:notices', 1.8, 'has noticed something'], ['rakko:gone', 4.2, 'what it came for is not there'], ['rakko:hungry', 2.5, 'hungry'], ['rakko:sleepy', 3.5, 'sleepy'], ['rakko:refuse', 1.5, 'refusing'], ['rakko:ask', 1.5, 'asking'],
  ],
  kame: [
    ['kame:crawl', 3.5, 'crawling'], ['kame:swim', 5, 'swimming'], ['kame:graze', 12, 'eating off the ground'], ['kame:bask', 25, 'sunning himself'], ['kame:hungry', 25, 'no strength left'], ['kame:asleep', 30, 'asleep'], ['kame:sleepy', 20, 'sleepy'], ['kame:watch', 20, 'looking far out'], ['kame:find', 8, 'picking something up with his nose'], ['kame:shelve', 4.2, 'putting something on a shelf'],
    ['kame:greets', 4, 'looking at someone'], ['kame:agrees', 3.2, 'nodding'], ['kame:refuses', 3, 'refusing'], ['kame:worked', 7, 'it worked'], ['kame:did-not', 3.5, 'it did not work'], ['kame:storm', 10, 'afloat in big waves'],
  ],
};
