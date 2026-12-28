export default {
  extends: ['stylelint-config-standard'],
  rules: {
    'color-no-hex': true,
    // CSS Modules class names are used as `styles.name` in TypeScript.
    'selector-class-pattern': '^[a-z][a-zA-Z0-9]*$',
  },
  overrides: [{ files: ['**/theme.css'], rules: { 'color-no-hex': null } }],
};
