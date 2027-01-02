import '@testing-library/jest-dom/vitest';
import { cleanup } from '@testing-library/react';
import { afterAll, afterEach, beforeAll } from 'vitest';
import { resetMockExercises } from '@/mocks/exercises/exerciseHandlers';
import { server } from '@/mocks/server';
import { resetMockTopics } from '@/mocks/topics/topicHandlers';

beforeAll(() => {
  server.listen({ onUnhandledFrame: 'error' });
});

afterEach(() => {
  cleanup();
  server.resetHandlers();
  resetMockTopics();
  resetMockExercises();
});

afterAll(() => {
  server.close();
});

// jsdom has no modal dialogs yet. Focus trapping and Esc are checked in a real browser.
// Tests of the Node scripts have no DOM at all.
if (typeof HTMLDialogElement !== 'undefined') {
  HTMLDialogElement.prototype.showModal = function showModal() {
    this.open = true;
  };
  HTMLDialogElement.prototype.close = function close() {
    this.open = false;
  };
}

// jsdom has no media queries. The app asks only for the colour scheme.
if (typeof window !== 'undefined') {
  window.matchMedia = (media) =>
    Object.assign(new EventTarget(), { media, matches: false }) as MediaQueryList;
}
