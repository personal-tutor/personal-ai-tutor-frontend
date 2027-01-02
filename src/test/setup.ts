import '@testing-library/jest-dom/vitest';
import { cleanup } from '@testing-library/react';
import { afterAll, afterEach, beforeAll } from 'vitest';
import { resetMockExercises } from '@/mocks/exercises/exerciseHandlers';
import { server } from '@/mocks/server';
import { resetMockChat } from '@/mocks/topics/chatHandlers';
import { resetMockTopics } from '@/mocks/topics/topicHandlers';

beforeAll(() => {
  server.listen({ onUnhandledFrame: 'error' });
});

afterEach(() => {
  cleanup();
  server.resetHandlers();
  resetMockTopics();
  resetMockExercises();
  resetMockChat();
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

// jsdom has no media queries. No query matches, so the tests see a narrow screen.
if (typeof window !== 'undefined') {
  window.matchMedia = (media) =>
    Object.assign(new EventTarget(), { media, matches: false }) as MediaQueryList;
}
