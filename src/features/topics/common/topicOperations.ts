import { graphql } from '@/gql';

export const TopicCardFragment = graphql(`
  fragment TopicCard on Topic {
    id
    name
    status
    memoryState
    passedSubtopicCount
    subtopicCount
  }
`);

export const TopicsQuery = graphql(`
  query Topics($after: String) {
    topics(after: $after) {
      totalCount
      edges {
        node {
          id
          ...TopicCard
        }
      }
      pageInfo {
        hasNextPage
        endCursor
      }
    }
  }
`);

export const ArchivedTopicsQuery = graphql(`
  query ArchivedTopics($after: String) {
    archivedTopics(after: $after) {
      totalCount
      edges {
        node {
          id
          name
        }
      }
      pageInfo {
        hasNextPage
        endCursor
      }
    }
  }
`);

export const TopicQuery = graphql(`
  query Topic($id: ID!) {
    topic(id: $id) {
      id
      name
      status
      planVersion
      generation {
        step
        errorCode
      }
      sources {
        id
        kind
        url
        approved
      }
      passedSubtopicCount
      subtopicCount
      nextSubtopic {
        id
        title
      }
      sections {
        id
        title
        subtopics {
          id
          title
          state
        }
      }
    }
  }
`);

export const ArchiveTopicMutation = graphql(`
  mutation ArchiveTopic($id: ID!) {
    archiveTopic(id: $id) {
      id
      status
    }
  }
`);

export const RestoreTopicMutation = graphql(`
  mutation RestoreTopic($id: ID!) {
    restoreTopic(id: $id) {
      id
      status
    }
  }
`);

export const DeleteTopicMutation = graphql(`
  mutation DeleteTopic($id: ID!) {
    deleteTopic(id: $id)
  }
`);

export const CreateTopicMutation = graphql(`
  mutation CreateTopic($input: CreateTopicInput!) {
    createTopic(input: $input) {
      id
      status
    }
  }
`);

export const UpdatePlanMutation = graphql(`
  mutation UpdatePlan($id: ID!, $input: UpdatePlanInput!) {
    updatePlan(id: $id, input: $input) {
      id
      planVersion
    }
  }
`);

export const ApprovePlanMutation = graphql(`
  mutation ApprovePlan($id: ID!, $planVersion: Int!) {
    approvePlan(id: $id, planVersion: $planVersion) {
      id
      status
    }
  }
`);

export const RetryTopicGenerationMutation = graphql(`
  mutation RetryTopicGeneration($id: ID!) {
    retryTopicGeneration(id: $id) {
      id
      status
      generation {
        step
        errorCode
      }
    }
  }
`);

export const SubtopicQuery = graphql(`
  query Subtopic($id: ID!) {
    subtopic(id: $id) {
      id
      title
      state
      summary
      generation {
        step
        errorCode
      }
      sources {
        id
        kind
        url
      }
      topic {
        id
        name
      }
    }
  }
`);

export const GenerateSubtopicMutation = graphql(`
  mutation GenerateSubtopic($id: ID!) {
    generateSubtopic(id: $id) {
      id
      state
      generation {
        step
        errorCode
      }
    }
  }
`);
