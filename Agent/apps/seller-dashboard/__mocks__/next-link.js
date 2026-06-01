const React = require('react');
function Link(props) {
  return React.createElement('a', props, props.children);
}
Link.displayName = 'Link';
module.exports = { default: Link, __esModule: true };
