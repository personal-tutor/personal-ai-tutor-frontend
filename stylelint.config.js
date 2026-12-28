export default {
  extends: ['stylelint-config-standard'],
  rules: {
    'color-no-hex': true,
    // Blank lines group related tokens in the theme.
    'custom-property-empty-line-before': null,
    // CSS Modules class names are used as `styles.name` in TypeScript.
    'selector-class-pattern': '^[a-z][a-zA-Z0-9]*$',
  },
  overrides: [{ files: ['**/theme.css'], rules: { 'color-no-hex': null } }],
};
