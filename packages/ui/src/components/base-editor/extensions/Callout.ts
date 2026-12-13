import { Node, mergeAttributes } from '@tiptap/core';

export type CalloutTone = 'info' | 'tip' | 'warning';

declare module '@tiptap/core' {
  interface Commands<ReturnType> {
    callout: {
      setCallout: (attributes?: { tone?: CalloutTone }) => ReturnType;
      toggleCallout: (attributes?: { tone?: CalloutTone }) => ReturnType;
    };
  }
}

/** Notion 风格 Callout 提示块节点。 */
export const Callout = Node.create({
  name: 'callout',

  group: 'block',
  content: 'block+',
  defining: true,

  addAttributes() {
    return {
      tone: {
        default: 'info',
        parseHTML: (element) => (element.getAttribute('data-tone') as CalloutTone) || 'info',
        renderHTML: (attributes) => ({
          'data-tone': attributes.tone || 'info',
        }),
      },
    };
  },

  parseHTML() {
    return [{ tag: 'div[data-type="callout"]' }];
  },

  renderHTML({ HTMLAttributes }) {
    const tone = HTMLAttributes['data-tone'] || 'info';
    return [
      'div',
      mergeAttributes(HTMLAttributes, {
        'data-type': 'callout',
        class: `fa-tiptap-callout is-${tone}`,
      }),
      0,
    ];
  },

  addCommands() {
    return {
      setCallout:
        (attributes) =>
        ({ commands }) =>
          commands.wrapIn(this.name, attributes),
      toggleCallout:
        (attributes) =>
        ({ commands }) =>
          commands.toggleWrap(this.name, attributes),
    };
  },
});

export default Callout;
