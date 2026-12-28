import { graphql } from 'msw/graphql';
import { HttpResponse } from 'msw/http';

export const api = graphql.link('/graphql');

export const handlers = [
  api.query('Health', () => HttpResponse.json({ data: { health: { status: 'ok' } } })),
];
