// GENERATED FILE, DO NOT EDIT: "pnpm codegen" writes it again.
// The graphql() function: it gives each query in the code its types.
/* eslint-disable */
import * as types from './graphql';
import type { TypedDocumentNode as DocumentNode } from '@graphql-typed-document-node/core';

/**
 * Map of all GraphQL operations in the project.
 *
 * This map has several performance disadvantages:
 * 1. It is not tree-shakeable, so it will include all operations in the project.
 * 2. It is not minifiable, so the string of a GraphQL query will be multiple times inside the bundle.
 * 3. It does not support dead code elimination, so it will add unused operations.
 *
 * Therefore it is highly recommended to use the babel or swc plugin for production.
 * Learn more about it here: https://the-guild.dev/graphql/codegen/plugins/presets/preset-client#reducing-bundle-size
 */
type Documents = {
    "\n  fragment ShownExercise on Exercise {\n    id\n    version\n    shownAs\n    question\n    answer\n    hint\n    explanation\n    docUrl\n    isAnswered\n    isSaved\n    options {\n      id\n      text\n      isCorrect\n    }\n    subtopic {\n      id\n      title\n      topic {\n        id\n        name\n      }\n    }\n  }\n": typeof types.ShownExerciseFragmentDoc,
    "\n  query QuizExercises($id: ID!) {\n    subtopic(id: $id) {\n      id\n      exercises {\n        ...ShownExercise\n      }\n    }\n  }\n": typeof types.QuizExercisesDocument,
    "\n  query RepeatExercises {\n    today {\n      exercises {\n        ...ShownExercise\n      }\n    }\n  }\n": typeof types.RepeatExercisesDocument,
    "\n  mutation SubmitAttempt($exerciseId: ID!, $version: Int!, $response: AttemptResponse!) {\n    submitAttempt(exerciseId: $exerciseId, version: $version, response: $response) {\n      version\n    }\n  }\n": typeof types.SubmitAttemptDocument,
    "\n  mutation ToggleExerciseSaved($id: ID!) {\n    toggleExerciseSaved(id: $id) {\n      id\n      isSaved\n    }\n  }\n": typeof types.ToggleExerciseSavedDocument,
    "\n  mutation UpdateExercise($id: ID!, $version: Int!, $input: UpdateExerciseInput!) {\n    updateExercise(id: $id, version: $version, input: $input) {\n      ...ShownExercise\n    }\n  }\n": typeof types.UpdateExerciseDocument,
    "\n  mutation DeleteExercise($id: ID!, $version: Int!) {\n    deleteExercise(id: $id, version: $version)\n  }\n": typeof types.DeleteExerciseDocument,
    "\n  mutation RegenerateExercise($id: ID!, $version: Int!) {\n    regenerateExercise(id: $id, version: $version) {\n      ...ShownExercise\n    }\n  }\n": typeof types.RegenerateExerciseDocument,
    "\n  query Health {\n    health {\n      status\n    }\n  }\n": typeof types.HealthDocument,
    "\n  fragment TopicCard on Topic {\n    id\n    name\n    status\n    memoryState\n    passedSubtopicCount\n    subtopicCount\n  }\n": typeof types.TopicCardFragmentDoc,
    "\n  query Topics($after: String) {\n    topics(after: $after) {\n      totalCount\n      edges {\n        node {\n          id\n          ...TopicCard\n        }\n      }\n      pageInfo {\n        hasNextPage\n        endCursor\n      }\n    }\n  }\n": typeof types.TopicsDocument,
    "\n  query ArchivedTopics($after: String) {\n    archivedTopics(after: $after) {\n      totalCount\n      edges {\n        node {\n          id\n          name\n        }\n      }\n      pageInfo {\n        hasNextPage\n        endCursor\n      }\n    }\n  }\n": typeof types.ArchivedTopicsDocument,
    "\n  query Topic($id: ID!) {\n    topic(id: $id) {\n      id\n      name\n      status\n      planVersion\n      generation {\n        step\n        errorCode\n      }\n      sources {\n        id\n        kind\n        url\n        approved\n      }\n      passedSubtopicCount\n      subtopicCount\n      nextSubtopic {\n        id\n        title\n      }\n      sections {\n        id\n        title\n        subtopics {\n          id\n          title\n          state\n        }\n      }\n    }\n  }\n": typeof types.TopicDocument,
    "\n  mutation ArchiveTopic($id: ID!) {\n    archiveTopic(id: $id) {\n      id\n      status\n    }\n  }\n": typeof types.ArchiveTopicDocument,
    "\n  mutation RestoreTopic($id: ID!) {\n    restoreTopic(id: $id) {\n      id\n      status\n    }\n  }\n": typeof types.RestoreTopicDocument,
    "\n  mutation DeleteTopic($id: ID!) {\n    deleteTopic(id: $id)\n  }\n": typeof types.DeleteTopicDocument,
    "\n  mutation CreateTopic($input: CreateTopicInput!) {\n    createTopic(input: $input) {\n      id\n      status\n    }\n  }\n": typeof types.CreateTopicDocument,
    "\n  mutation UpdatePlan($id: ID!, $input: UpdatePlanInput!) {\n    updatePlan(id: $id, input: $input) {\n      id\n      planVersion\n    }\n  }\n": typeof types.UpdatePlanDocument,
    "\n  mutation ApprovePlan($id: ID!, $planVersion: Int!) {\n    approvePlan(id: $id, planVersion: $planVersion) {\n      id\n      status\n    }\n  }\n": typeof types.ApprovePlanDocument,
    "\n  mutation RetryTopicGeneration($id: ID!) {\n    retryTopicGeneration(id: $id) {\n      id\n      status\n      generation {\n        step\n        errorCode\n      }\n    }\n  }\n": typeof types.RetryTopicGenerationDocument,
    "\n  query Subtopic($id: ID!) {\n    subtopic(id: $id) {\n      id\n      title\n      state\n      summary\n      generation {\n        step\n        errorCode\n      }\n      sources {\n        id\n        kind\n        url\n      }\n      topic {\n        id\n        name\n      }\n    }\n  }\n": typeof types.SubtopicDocument,
    "\n  mutation GenerateSubtopic($id: ID!) {\n    generateSubtopic(id: $id) {\n      id\n      state\n      generation {\n        step\n        errorCode\n      }\n    }\n  }\n": typeof types.GenerateSubtopicDocument,
    "\n  query SubtopicMessages($id: ID!, $after: String) {\n    subtopic(id: $id) {\n      id\n      messages(after: $after) {\n        edges {\n          node {\n            id\n            role\n            content\n            isFromModelKnowledge\n            source {\n              id\n              kind\n              url\n            }\n          }\n        }\n        pageInfo {\n          hasNextPage\n          endCursor\n        }\n      }\n    }\n  }\n": typeof types.SubtopicMessagesDocument,
    "\n  query Usage {\n    usage {\n      isLimitReached\n    }\n  }\n": typeof types.UsageDocument,
    "\n  mutation AskQuestion($subtopicId: ID!, $text: String!) {\n    askQuestion(subtopicId: $subtopicId, text: $text) {\n      id\n    }\n  }\n": typeof types.AskQuestionDocument,
    "\n  mutation SaveAnswerToSummary($messageId: ID!) {\n    saveAnswerToSummary(messageId: $messageId) {\n      id\n      summary\n    }\n  }\n": typeof types.SaveAnswerToSummaryDocument,
    "\n  mutation CreateExerciseFromAnswer($messageId: ID!) {\n    createExerciseFromAnswer(messageId: $messageId) {\n      id\n    }\n  }\n": typeof types.CreateExerciseFromAnswerDocument,
};
const documents: Documents = {
    "\n  fragment ShownExercise on Exercise {\n    id\n    version\n    shownAs\n    question\n    answer\n    hint\n    explanation\n    docUrl\n    isAnswered\n    isSaved\n    options {\n      id\n      text\n      isCorrect\n    }\n    subtopic {\n      id\n      title\n      topic {\n        id\n        name\n      }\n    }\n  }\n": types.ShownExerciseFragmentDoc,
    "\n  query QuizExercises($id: ID!) {\n    subtopic(id: $id) {\n      id\n      exercises {\n        ...ShownExercise\n      }\n    }\n  }\n": types.QuizExercisesDocument,
    "\n  query RepeatExercises {\n    today {\n      exercises {\n        ...ShownExercise\n      }\n    }\n  }\n": types.RepeatExercisesDocument,
    "\n  mutation SubmitAttempt($exerciseId: ID!, $version: Int!, $response: AttemptResponse!) {\n    submitAttempt(exerciseId: $exerciseId, version: $version, response: $response) {\n      version\n    }\n  }\n": types.SubmitAttemptDocument,
    "\n  mutation ToggleExerciseSaved($id: ID!) {\n    toggleExerciseSaved(id: $id) {\n      id\n      isSaved\n    }\n  }\n": types.ToggleExerciseSavedDocument,
    "\n  mutation UpdateExercise($id: ID!, $version: Int!, $input: UpdateExerciseInput!) {\n    updateExercise(id: $id, version: $version, input: $input) {\n      ...ShownExercise\n    }\n  }\n": types.UpdateExerciseDocument,
    "\n  mutation DeleteExercise($id: ID!, $version: Int!) {\n    deleteExercise(id: $id, version: $version)\n  }\n": types.DeleteExerciseDocument,
    "\n  mutation RegenerateExercise($id: ID!, $version: Int!) {\n    regenerateExercise(id: $id, version: $version) {\n      ...ShownExercise\n    }\n  }\n": types.RegenerateExerciseDocument,
    "\n  query Health {\n    health {\n      status\n    }\n  }\n": types.HealthDocument,
    "\n  fragment TopicCard on Topic {\n    id\n    name\n    status\n    memoryState\n    passedSubtopicCount\n    subtopicCount\n  }\n": types.TopicCardFragmentDoc,
    "\n  query Topics($after: String) {\n    topics(after: $after) {\n      totalCount\n      edges {\n        node {\n          id\n          ...TopicCard\n        }\n      }\n      pageInfo {\n        hasNextPage\n        endCursor\n      }\n    }\n  }\n": types.TopicsDocument,
    "\n  query ArchivedTopics($after: String) {\n    archivedTopics(after: $after) {\n      totalCount\n      edges {\n        node {\n          id\n          name\n        }\n      }\n      pageInfo {\n        hasNextPage\n        endCursor\n      }\n    }\n  }\n": types.ArchivedTopicsDocument,
    "\n  query Topic($id: ID!) {\n    topic(id: $id) {\n      id\n      name\n      status\n      planVersion\n      generation {\n        step\n        errorCode\n      }\n      sources {\n        id\n        kind\n        url\n        approved\n      }\n      passedSubtopicCount\n      subtopicCount\n      nextSubtopic {\n        id\n        title\n      }\n      sections {\n        id\n        title\n        subtopics {\n          id\n          title\n          state\n        }\n      }\n    }\n  }\n": types.TopicDocument,
    "\n  mutation ArchiveTopic($id: ID!) {\n    archiveTopic(id: $id) {\n      id\n      status\n    }\n  }\n": types.ArchiveTopicDocument,
    "\n  mutation RestoreTopic($id: ID!) {\n    restoreTopic(id: $id) {\n      id\n      status\n    }\n  }\n": types.RestoreTopicDocument,
    "\n  mutation DeleteTopic($id: ID!) {\n    deleteTopic(id: $id)\n  }\n": types.DeleteTopicDocument,
    "\n  mutation CreateTopic($input: CreateTopicInput!) {\n    createTopic(input: $input) {\n      id\n      status\n    }\n  }\n": types.CreateTopicDocument,
    "\n  mutation UpdatePlan($id: ID!, $input: UpdatePlanInput!) {\n    updatePlan(id: $id, input: $input) {\n      id\n      planVersion\n    }\n  }\n": types.UpdatePlanDocument,
    "\n  mutation ApprovePlan($id: ID!, $planVersion: Int!) {\n    approvePlan(id: $id, planVersion: $planVersion) {\n      id\n      status\n    }\n  }\n": types.ApprovePlanDocument,
    "\n  mutation RetryTopicGeneration($id: ID!) {\n    retryTopicGeneration(id: $id) {\n      id\n      status\n      generation {\n        step\n        errorCode\n      }\n    }\n  }\n": types.RetryTopicGenerationDocument,
    "\n  query Subtopic($id: ID!) {\n    subtopic(id: $id) {\n      id\n      title\n      state\n      summary\n      generation {\n        step\n        errorCode\n      }\n      sources {\n        id\n        kind\n        url\n      }\n      topic {\n        id\n        name\n      }\n    }\n  }\n": types.SubtopicDocument,
    "\n  mutation GenerateSubtopic($id: ID!) {\n    generateSubtopic(id: $id) {\n      id\n      state\n      generation {\n        step\n        errorCode\n      }\n    }\n  }\n": types.GenerateSubtopicDocument,
    "\n  query SubtopicMessages($id: ID!, $after: String) {\n    subtopic(id: $id) {\n      id\n      messages(after: $after) {\n        edges {\n          node {\n            id\n            role\n            content\n            isFromModelKnowledge\n            source {\n              id\n              kind\n              url\n            }\n          }\n        }\n        pageInfo {\n          hasNextPage\n          endCursor\n        }\n      }\n    }\n  }\n": types.SubtopicMessagesDocument,
    "\n  query Usage {\n    usage {\n      isLimitReached\n    }\n  }\n": types.UsageDocument,
    "\n  mutation AskQuestion($subtopicId: ID!, $text: String!) {\n    askQuestion(subtopicId: $subtopicId, text: $text) {\n      id\n    }\n  }\n": types.AskQuestionDocument,
    "\n  mutation SaveAnswerToSummary($messageId: ID!) {\n    saveAnswerToSummary(messageId: $messageId) {\n      id\n      summary\n    }\n  }\n": types.SaveAnswerToSummaryDocument,
    "\n  mutation CreateExerciseFromAnswer($messageId: ID!) {\n    createExerciseFromAnswer(messageId: $messageId) {\n      id\n    }\n  }\n": types.CreateExerciseFromAnswerDocument,
};

/**
 * The graphql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 *
 *
 * @example
 * ```ts
 * const query = graphql(`query GetUser($id: ID!) { user(id: $id) { name } }`);
 * ```
 *
 * The query argument is unknown!
 * Please regenerate the types.
 */
export function graphql(source: string): unknown;

/**
 * The graphql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function graphql(source: "\n  fragment ShownExercise on Exercise {\n    id\n    version\n    shownAs\n    question\n    answer\n    hint\n    explanation\n    docUrl\n    isAnswered\n    isSaved\n    options {\n      id\n      text\n      isCorrect\n    }\n    subtopic {\n      id\n      title\n      topic {\n        id\n        name\n      }\n    }\n  }\n"): (typeof documents)["\n  fragment ShownExercise on Exercise {\n    id\n    version\n    shownAs\n    question\n    answer\n    hint\n    explanation\n    docUrl\n    isAnswered\n    isSaved\n    options {\n      id\n      text\n      isCorrect\n    }\n    subtopic {\n      id\n      title\n      topic {\n        id\n        name\n      }\n    }\n  }\n"];
/**
 * The graphql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function graphql(source: "\n  query QuizExercises($id: ID!) {\n    subtopic(id: $id) {\n      id\n      exercises {\n        ...ShownExercise\n      }\n    }\n  }\n"): (typeof documents)["\n  query QuizExercises($id: ID!) {\n    subtopic(id: $id) {\n      id\n      exercises {\n        ...ShownExercise\n      }\n    }\n  }\n"];
/**
 * The graphql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function graphql(source: "\n  query RepeatExercises {\n    today {\n      exercises {\n        ...ShownExercise\n      }\n    }\n  }\n"): (typeof documents)["\n  query RepeatExercises {\n    today {\n      exercises {\n        ...ShownExercise\n      }\n    }\n  }\n"];
/**
 * The graphql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function graphql(source: "\n  mutation SubmitAttempt($exerciseId: ID!, $version: Int!, $response: AttemptResponse!) {\n    submitAttempt(exerciseId: $exerciseId, version: $version, response: $response) {\n      version\n    }\n  }\n"): (typeof documents)["\n  mutation SubmitAttempt($exerciseId: ID!, $version: Int!, $response: AttemptResponse!) {\n    submitAttempt(exerciseId: $exerciseId, version: $version, response: $response) {\n      version\n    }\n  }\n"];
/**
 * The graphql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function graphql(source: "\n  mutation ToggleExerciseSaved($id: ID!) {\n    toggleExerciseSaved(id: $id) {\n      id\n      isSaved\n    }\n  }\n"): (typeof documents)["\n  mutation ToggleExerciseSaved($id: ID!) {\n    toggleExerciseSaved(id: $id) {\n      id\n      isSaved\n    }\n  }\n"];
/**
 * The graphql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function graphql(source: "\n  mutation UpdateExercise($id: ID!, $version: Int!, $input: UpdateExerciseInput!) {\n    updateExercise(id: $id, version: $version, input: $input) {\n      ...ShownExercise\n    }\n  }\n"): (typeof documents)["\n  mutation UpdateExercise($id: ID!, $version: Int!, $input: UpdateExerciseInput!) {\n    updateExercise(id: $id, version: $version, input: $input) {\n      ...ShownExercise\n    }\n  }\n"];
/**
 * The graphql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function graphql(source: "\n  mutation DeleteExercise($id: ID!, $version: Int!) {\n    deleteExercise(id: $id, version: $version)\n  }\n"): (typeof documents)["\n  mutation DeleteExercise($id: ID!, $version: Int!) {\n    deleteExercise(id: $id, version: $version)\n  }\n"];
/**
 * The graphql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function graphql(source: "\n  mutation RegenerateExercise($id: ID!, $version: Int!) {\n    regenerateExercise(id: $id, version: $version) {\n      ...ShownExercise\n    }\n  }\n"): (typeof documents)["\n  mutation RegenerateExercise($id: ID!, $version: Int!) {\n    regenerateExercise(id: $id, version: $version) {\n      ...ShownExercise\n    }\n  }\n"];
/**
 * The graphql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function graphql(source: "\n  query Health {\n    health {\n      status\n    }\n  }\n"): (typeof documents)["\n  query Health {\n    health {\n      status\n    }\n  }\n"];
/**
 * The graphql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function graphql(source: "\n  fragment TopicCard on Topic {\n    id\n    name\n    status\n    memoryState\n    passedSubtopicCount\n    subtopicCount\n  }\n"): (typeof documents)["\n  fragment TopicCard on Topic {\n    id\n    name\n    status\n    memoryState\n    passedSubtopicCount\n    subtopicCount\n  }\n"];
/**
 * The graphql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function graphql(source: "\n  query Topics($after: String) {\n    topics(after: $after) {\n      totalCount\n      edges {\n        node {\n          id\n          ...TopicCard\n        }\n      }\n      pageInfo {\n        hasNextPage\n        endCursor\n      }\n    }\n  }\n"): (typeof documents)["\n  query Topics($after: String) {\n    topics(after: $after) {\n      totalCount\n      edges {\n        node {\n          id\n          ...TopicCard\n        }\n      }\n      pageInfo {\n        hasNextPage\n        endCursor\n      }\n    }\n  }\n"];
/**
 * The graphql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function graphql(source: "\n  query ArchivedTopics($after: String) {\n    archivedTopics(after: $after) {\n      totalCount\n      edges {\n        node {\n          id\n          name\n        }\n      }\n      pageInfo {\n        hasNextPage\n        endCursor\n      }\n    }\n  }\n"): (typeof documents)["\n  query ArchivedTopics($after: String) {\n    archivedTopics(after: $after) {\n      totalCount\n      edges {\n        node {\n          id\n          name\n        }\n      }\n      pageInfo {\n        hasNextPage\n        endCursor\n      }\n    }\n  }\n"];
/**
 * The graphql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function graphql(source: "\n  query Topic($id: ID!) {\n    topic(id: $id) {\n      id\n      name\n      status\n      planVersion\n      generation {\n        step\n        errorCode\n      }\n      sources {\n        id\n        kind\n        url\n        approved\n      }\n      passedSubtopicCount\n      subtopicCount\n      nextSubtopic {\n        id\n        title\n      }\n      sections {\n        id\n        title\n        subtopics {\n          id\n          title\n          state\n        }\n      }\n    }\n  }\n"): (typeof documents)["\n  query Topic($id: ID!) {\n    topic(id: $id) {\n      id\n      name\n      status\n      planVersion\n      generation {\n        step\n        errorCode\n      }\n      sources {\n        id\n        kind\n        url\n        approved\n      }\n      passedSubtopicCount\n      subtopicCount\n      nextSubtopic {\n        id\n        title\n      }\n      sections {\n        id\n        title\n        subtopics {\n          id\n          title\n          state\n        }\n      }\n    }\n  }\n"];
/**
 * The graphql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function graphql(source: "\n  mutation ArchiveTopic($id: ID!) {\n    archiveTopic(id: $id) {\n      id\n      status\n    }\n  }\n"): (typeof documents)["\n  mutation ArchiveTopic($id: ID!) {\n    archiveTopic(id: $id) {\n      id\n      status\n    }\n  }\n"];
/**
 * The graphql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function graphql(source: "\n  mutation RestoreTopic($id: ID!) {\n    restoreTopic(id: $id) {\n      id\n      status\n    }\n  }\n"): (typeof documents)["\n  mutation RestoreTopic($id: ID!) {\n    restoreTopic(id: $id) {\n      id\n      status\n    }\n  }\n"];
/**
 * The graphql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function graphql(source: "\n  mutation DeleteTopic($id: ID!) {\n    deleteTopic(id: $id)\n  }\n"): (typeof documents)["\n  mutation DeleteTopic($id: ID!) {\n    deleteTopic(id: $id)\n  }\n"];
/**
 * The graphql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function graphql(source: "\n  mutation CreateTopic($input: CreateTopicInput!) {\n    createTopic(input: $input) {\n      id\n      status\n    }\n  }\n"): (typeof documents)["\n  mutation CreateTopic($input: CreateTopicInput!) {\n    createTopic(input: $input) {\n      id\n      status\n    }\n  }\n"];
/**
 * The graphql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function graphql(source: "\n  mutation UpdatePlan($id: ID!, $input: UpdatePlanInput!) {\n    updatePlan(id: $id, input: $input) {\n      id\n      planVersion\n    }\n  }\n"): (typeof documents)["\n  mutation UpdatePlan($id: ID!, $input: UpdatePlanInput!) {\n    updatePlan(id: $id, input: $input) {\n      id\n      planVersion\n    }\n  }\n"];
/**
 * The graphql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function graphql(source: "\n  mutation ApprovePlan($id: ID!, $planVersion: Int!) {\n    approvePlan(id: $id, planVersion: $planVersion) {\n      id\n      status\n    }\n  }\n"): (typeof documents)["\n  mutation ApprovePlan($id: ID!, $planVersion: Int!) {\n    approvePlan(id: $id, planVersion: $planVersion) {\n      id\n      status\n    }\n  }\n"];
/**
 * The graphql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function graphql(source: "\n  mutation RetryTopicGeneration($id: ID!) {\n    retryTopicGeneration(id: $id) {\n      id\n      status\n      generation {\n        step\n        errorCode\n      }\n    }\n  }\n"): (typeof documents)["\n  mutation RetryTopicGeneration($id: ID!) {\n    retryTopicGeneration(id: $id) {\n      id\n      status\n      generation {\n        step\n        errorCode\n      }\n    }\n  }\n"];
/**
 * The graphql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function graphql(source: "\n  query Subtopic($id: ID!) {\n    subtopic(id: $id) {\n      id\n      title\n      state\n      summary\n      generation {\n        step\n        errorCode\n      }\n      sources {\n        id\n        kind\n        url\n      }\n      topic {\n        id\n        name\n      }\n    }\n  }\n"): (typeof documents)["\n  query Subtopic($id: ID!) {\n    subtopic(id: $id) {\n      id\n      title\n      state\n      summary\n      generation {\n        step\n        errorCode\n      }\n      sources {\n        id\n        kind\n        url\n      }\n      topic {\n        id\n        name\n      }\n    }\n  }\n"];
/**
 * The graphql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function graphql(source: "\n  mutation GenerateSubtopic($id: ID!) {\n    generateSubtopic(id: $id) {\n      id\n      state\n      generation {\n        step\n        errorCode\n      }\n    }\n  }\n"): (typeof documents)["\n  mutation GenerateSubtopic($id: ID!) {\n    generateSubtopic(id: $id) {\n      id\n      state\n      generation {\n        step\n        errorCode\n      }\n    }\n  }\n"];
/**
 * The graphql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function graphql(source: "\n  query SubtopicMessages($id: ID!, $after: String) {\n    subtopic(id: $id) {\n      id\n      messages(after: $after) {\n        edges {\n          node {\n            id\n            role\n            content\n            isFromModelKnowledge\n            source {\n              id\n              kind\n              url\n            }\n          }\n        }\n        pageInfo {\n          hasNextPage\n          endCursor\n        }\n      }\n    }\n  }\n"): (typeof documents)["\n  query SubtopicMessages($id: ID!, $after: String) {\n    subtopic(id: $id) {\n      id\n      messages(after: $after) {\n        edges {\n          node {\n            id\n            role\n            content\n            isFromModelKnowledge\n            source {\n              id\n              kind\n              url\n            }\n          }\n        }\n        pageInfo {\n          hasNextPage\n          endCursor\n        }\n      }\n    }\n  }\n"];
/**
 * The graphql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function graphql(source: "\n  query Usage {\n    usage {\n      isLimitReached\n    }\n  }\n"): (typeof documents)["\n  query Usage {\n    usage {\n      isLimitReached\n    }\n  }\n"];
/**
 * The graphql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function graphql(source: "\n  mutation AskQuestion($subtopicId: ID!, $text: String!) {\n    askQuestion(subtopicId: $subtopicId, text: $text) {\n      id\n    }\n  }\n"): (typeof documents)["\n  mutation AskQuestion($subtopicId: ID!, $text: String!) {\n    askQuestion(subtopicId: $subtopicId, text: $text) {\n      id\n    }\n  }\n"];
/**
 * The graphql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function graphql(source: "\n  mutation SaveAnswerToSummary($messageId: ID!) {\n    saveAnswerToSummary(messageId: $messageId) {\n      id\n      summary\n    }\n  }\n"): (typeof documents)["\n  mutation SaveAnswerToSummary($messageId: ID!) {\n    saveAnswerToSummary(messageId: $messageId) {\n      id\n      summary\n    }\n  }\n"];
/**
 * The graphql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function graphql(source: "\n  mutation CreateExerciseFromAnswer($messageId: ID!) {\n    createExerciseFromAnswer(messageId: $messageId) {\n      id\n    }\n  }\n"): (typeof documents)["\n  mutation CreateExerciseFromAnswer($messageId: ID!) {\n    createExerciseFromAnswer(messageId: $messageId) {\n      id\n    }\n  }\n"];

export function graphql(source: string) {
  return (documents as any)[source] ?? {};
}

export type DocumentType<TDocumentNode extends DocumentNode<any, any>> = TDocumentNode extends DocumentNode<  infer TType,  any>  ? TType  : never;