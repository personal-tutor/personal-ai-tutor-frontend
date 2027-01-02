import { graphql } from '@/gql';

export const UsageQuery = graphql(`
  query Usage {
    usage {
      spentUsd
      limitUsd
      isLimitReached
    }
  }
`);
