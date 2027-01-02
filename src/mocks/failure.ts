import { HttpResponse } from 'msw/http';

// One response type for both outcomes, which the types of the MSW handlers need.
export interface Answer {
  data?: Record<string, unknown>;
  errors?: { message: string }[];
}

export const failure = () =>
  HttpResponse.json<Answer>({ errors: [{ message: 'Something went wrong' }] });
