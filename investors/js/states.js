/* Reusable screen states (Tolpods v3): empty, loading skeleton, error, permission denied, session expired.
   Each says what happened, whose side it is on, and gives one next step. */
import { h } from './util.js';
export const emptyState = ({ title, why, actionLabel, onAction }) => h('div', { class: 'empty state', role: 'status' },
  h('b', {}, title), h('p', {}, why), actionLabel ? h('button', { class: 'btn sm', onclick: onAction }, actionLabel) : null);
export const skeleton = (rows = 4) => h('div', { class: 'skel', 'aria-busy': 'true', 'aria-label': 'Loading' }, ...Array.from({ length: rows }, () => h('i', {})));
export const errorState = ({ what = 'Something went wrong.', side = 'ours', fix = 'Please try again in a minute.', onRetry }) => h('div', { class: 'state err-state', role: 'alert' },
  h('b', {}, what), h('p', {}, side === 'yours' ? fix : `This is on our side, not yours. ${fix}`), onRetry ? h('button', { class: 'btn sm', onclick: onRetry }, 'Try again') : null);
export const deniedState = ({ why = 'You need permission to see this page.', other = 'Ask a Tolpods owner to add you.' }) => h('div', { class: 'state', role: 'alert' }, h('b', {}, 'Access needed'), h('p', {}, why + ' ' + other));
export const expiredBanner = mins => h('div', { class: 'banner warn', role: 'status' }, `You were signed out after ${mins} minutes. Your work was saved. Sign in again and you will return to the same place.`);
