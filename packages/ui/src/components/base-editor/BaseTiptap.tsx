import React, { CSSProperties, useCallback, useEffect, useImperativeHandle, useMemo, useRef, useState } from 'react';
import { Editor, EditorContent, useEditor } from '@tiptap/react';
import StarterKit from '@tiptap/starter-kit';
import Underline from '@tiptap/extension-underline';
import TextStyle from '@tiptap/extension-text-style';
import Color from '@tiptap/extension-color';
import FontFamily from '@tiptap/extension-font-family';
import TextAlign from '@tiptap/extension-text-align';
import Link from '@tiptap/extension-link';
import Image from '@tiptap/extension-image';
import Table from '@tiptap/extension-table';
import TableRow from '@tiptap/extension-table-row';
import TableCell from '@tiptap/extension-table-cell';
import TableHeader from '@tiptap/extension-table-header';
import CodeBlockLowlight from '@tiptap/extension-code-block-lowlight';
import Placeholder from '@tiptap/extension-placeholder';
import CharacterCount from '@tiptap/extension-character-count';
import TaskList from '@tiptap/extension-task-list';
import TaskItem from '@tiptap/extension-task-item';
import { common, createLowlight } from 'lowlight';
import {
  AlignCenterOutlined,
  AlignLeftOutlined,
  AlignRightOutlined,
  BoldOutlined,
  CheckSquareOutlined,
  CodeOutlined,
  DeleteOutlined,
  FontColorsOutlined,
  InsertRowAboveOutlined,
  InsertRowBelowOutlined,
  InsertRowLeftOutlined,
  InsertRowRightOutlined,
  ItalicOutlined,
  LinkOutlined,
  MinusOutlined,
  OrderedListOutlined,
  PictureOutlined,
  RedoOutlined,
  StrikethroughOutlined,
  TableOutlined,
  UnderlineOutlined,
  UndoOutlined,
  UnorderedListOutlined,
} from '@ant-design/icons';
import { Button, Dropdown, Input, Popover, Select, Spin, Tooltip, message } from 'antd';
import { fileSaveApi } from '@ui/services/base';
import FontSize from './extensions/FontSize';
import './BaseTiptap.scss';

const lowlight = createLowlight(common);

export interface BaseTiptapHeading {
  index: number;
  level: number;
  text: string;
}

export interface BaseTiptapRef {
  getContent: () => string;
  setContent: (html: string) => void;
  scrollToHeading: (index: number) => void;
  getEditor: () => Editor | null;
}

export interface BaseTiptapProps {
  initialValue?: string;
  value?: string;
  onChange?: (html: string) => void;
  onSave?: (html: string) => void;
  onReady?: () => void;
  onHeadingsChange?: (headings: BaseTiptapHeading[], activeIndex: number) => void;
  placeholder?: string;
  readOnly?: boolean;
  style?: CSSProperties;
  className?: string;
  loading?: boolean;
  showStatusBar?: boolean;
}

const BLOCK_OPTIONS = [
  { label: '段落', value: 'paragraph' },
  { label: '标题 1', value: 'h1' },
  { label: '标题 2', value: 'h2' },
  { label: '标题 3', value: 'h3' },
  { label: '标题 4', value: 'h4' },
];

const FONT_OPTIONS = [
  { label: '默认字体', value: '' },
  { label: '微软雅黑', value: 'Microsoft YaHei, Helvetica Neue, PingFang SC' },
  { label: '苹果苹方', value: 'PingFang SC, Microsoft YaHei' },
  { label: '宋体', value: 'simsun, serif' },
  { label: '等宽字体', value: 'Consolas, Courier New, monospace' },
];

const FONT_SIZE_OPTIONS = [
  { label: '默认', value: '' },
  { label: '12px', value: '12px' },
  { label: '14px', value: '14px' },
  { label: '16px', value: '16px' },
  { label: '18px', value: '18px' },
  { label: '20px', value: '20px' },
  { label: '24px', value: '24px' },
];

const TEXT_COLORS = [
  '#E1E2ED', '#94A3B8', '#1F2937', '#EF4444', '#F97316', '#F59E0B',
  '#10B981', '#06B6D4', '#3B82F6', '#6366F1', '#8B5CF6', '#EC4899',
];

function extractHeadings(editor: Editor): { headings: BaseTiptapHeading[]; activeIndex: number } {
  const root = editor.view?.dom;
  if (!root) return { headings: [], activeIndex: 0 };

  const nodes = Array.from(root.querySelectorAll('h1, h2, h3, h4')) as HTMLElement[];
  const headings: BaseTiptapHeading[] = [];
  const matchedNodes: HTMLElement[] = [];

  for (const el of nodes) {
    const text = (el.textContent || '').trim();
    if (!text) continue;
    const level = Number(el.tagName.slice(1)) || 2;
    headings.push({ index: headings.length, level, text });
    matchedNodes.push(el);
  }

  let activeIndex = 0;
  try {
    const { from } = editor.state.selection;
    const domAtPos = editor.view.domAtPos(from);
    const selNode = domAtPos.node;
    for (let i = 0; i < matchedNodes.length; i++) {
      const h = matchedNodes[i];
      if (h === selNode || h.contains(selNode) || (h.compareDocumentPosition(selNode) & Node.DOCUMENT_POSITION_FOLLOWING) !== 0) {
        activeIndex = i;
      }
    }
  } catch {
    // 编辑器刚挂载或选区未就绪时忽略
  }

  return { headings, activeIndex };
}

/**
 * 基于 MIT 版 Tiptap 的富文本编辑器组件。
 */
const BaseTiptap = React.forwardRef<BaseTiptapRef, BaseTiptapProps>(function BaseTiptap(
  {
    initialValue,
    value,
    onChange,
    onSave,
    onReady,
    onHeadingsChange,
    placeholder = '请输入内容...',
    readOnly = false,
    style,
    className,
    loading = false,
    showStatusBar = true,
  },
  ref,
) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const onChangeRef = useRef(onChange);
  const onSaveRef = useRef(onSave);
  const onReadyRef = useRef(onReady);
  const onHeadingsChangeRef = useRef(onHeadingsChange);

  onChangeRef.current = onChange;
  onSaveRef.current = onSave;
  onReadyRef.current = onReady;
  onHeadingsChangeRef.current = onHeadingsChange;

  const [, setSelectionTick] = useState(0);
  const [linkOpen, setLinkOpen] = useState(false);
  const [linkUrl, setLinkUrl] = useState('');
  const [colorOpen, setColorOpen] = useState(false);

  const uploadAndInsertImage = useCallback(async (file: File, targetEditor: Editor) => {
    if (!file.type.startsWith('image/')) return;
    if (file.size / 1024 / 1024 > 10) {
      message.error('上传失败，图片大小请控制在 10M 以内');
      return;
    }
    const formData = new FormData();
    formData.append('file', file, file.name);
    const res = await fileSaveApi.uploadFileForm(formData);
    const url = fileSaveApi.genLocalGetFile(res.data.id);
    targetEditor.chain().focus().setImage({ src: url, alt: file.name }).run();
  }, []);

  const extensions = useMemo(
    () => [
      StarterKit.configure({
        codeBlock: false,
      }),
      Underline,
      TextStyle,
      FontSize,
      Color,
      FontFamily,
      TextAlign.configure({
        types: ['heading', 'paragraph'],
      }),
      Link.configure({
        openOnClick: false,
        autolink: true,
      }),
      Image.configure({
        allowBase64: true,
      }),
      Table.configure({
        resizable: true,
      }),
      TableRow,
      TableHeader,
      TableCell,
      CodeBlockLowlight.configure({
        lowlight,
      }),
      TaskList,
      TaskItem.configure({
        nested: true,
      }),
      Placeholder.configure({
        placeholder,
      }),
      CharacterCount,
    ],
    [placeholder],
  );

  const notifyOutline = useCallback((ed: Editor) => {
    if (!onHeadingsChangeRef.current) return;
    const { headings, activeIndex } = extractHeadings(ed);
    onHeadingsChangeRef.current(headings, activeIndex);
  }, []);

  const editor = useEditor({
    extensions,
    content: value ?? initialValue ?? '',
    editable: !readOnly,
    editorProps: {
      attributes: {
        class: 'fa-tiptap-prose',
      },
      handleKeyDown: (_view, event) => {
        if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 's') {
          event.preventDefault();
          if (editor) {
            onSaveRef.current?.(editor.getHTML());
          }
          return true;
        }
        return false;
      },
      handleDrop: (view, event, _slice, moved) => {
        if (moved || !event.dataTransfer?.files?.length) return false;
        const files = Array.from(event.dataTransfer.files).filter((f) => f.type.startsWith('image/'));
        if (!files.length) return false;
        event.preventDefault();
        const coords = view.posAtCoords({ left: event.clientX, top: event.clientY });
        if (coords && editor) {
          editor.commands.setTextSelection(coords.pos);
        }
        if (editor) {
          files.forEach((f) => {
            void uploadAndInsertImage(f, editor);
          });
        }
        return true;
      },
      handlePaste: (_view, event) => {
        const items = Array.from(event.clipboardData?.items || []);
        const imageFiles = items
          .filter((item) => item.type.startsWith('image/'))
          .map((item) => item.getAsFile())
          .filter((f): f is File => Boolean(f));
        if (!imageFiles.length || !editor) return false;
        event.preventDefault();
        imageFiles.forEach((f) => {
          void uploadAndInsertImage(f, editor);
        });
        return true;
      },
    },
    onCreate: ({ editor: ed }) => {
      notifyOutline(ed);
      onReadyRef.current?.();
    },
    onUpdate: ({ editor: ed }) => {
      setSelectionTick((n) => n + 1);
      notifyOutline(ed);
      onChangeRef.current?.(ed.getHTML());
    },
    onSelectionUpdate: ({ editor: ed }) => {
      setSelectionTick((n) => n + 1);
      notifyOutline(ed);
    },
  });

  useEffect(() => {
    if (!editor) return;
    editor.setEditable(!readOnly);
  }, [editor, readOnly]);

  useEffect(() => {
    if (!editor || value === undefined) return;
    if (value !== editor.getHTML()) {
      editor.commands.setContent(value || '', false);
      notifyOutline(editor);
    }
  }, [editor, value, notifyOutline]);

  useImperativeHandle(
    ref,
    () => ({
      getContent: () => (editor ? editor.getHTML() : ''),
      setContent: (html: string) => {
        if (!editor) return;
        editor.commands.setContent(html || '', false);
        notifyOutline(editor);
      },
      scrollToHeading: (index: number) => {
        const root = editor?.view?.dom;
        if (!root) return;
        const nodes = (Array.from(root.querySelectorAll('h1, h2, h3, h4')) as HTMLElement[]).filter(
          (el) => (el.textContent || '').trim().length > 0,
        );
        const target = nodes[index];
        if (!target) return;
        target.scrollIntoView({ behavior: 'smooth', block: 'start' });
      },
      getEditor: () => editor,
    }),
    [editor, notifyOutline],
  );

  const currentBlock = useMemo(() => {
    if (!editor) return 'paragraph';
    for (const level of [1, 2, 3, 4] as const) {
      if (editor.isActive('heading', { level })) return `h${level}`;
    }
    return 'paragraph';
  }, [editor, editor?.state.selection]);

  const currentFontFamily = editor?.getAttributes('textStyle')?.fontFamily || '';
  const currentFontSize = editor?.getAttributes('textStyle')?.fontSize || '';
  const charCount = editor?.storage.characterCount?.characters() ?? 0;

  function applyBlock(val: string) {
    if (!editor) return;
    if (val === 'paragraph') {
      editor.chain().focus().setParagraph().run();
      return;
    }
    const level = Number(val.slice(1)) as 1 | 2 | 3 | 4;
    editor.chain().focus().toggleHeading({ level }).run();
  }

  function applyFontFamily(val: string) {
    if (!editor) return;
    if (!val) {
      editor.chain().focus().unsetFontFamily().run();
    } else {
      editor.chain().focus().setFontFamily(val).run();
    }
  }

  function applyFontSize(val: string) {
    if (!editor) return;
    if (!val) {
      editor.chain().focus().unsetFontSize().run();
    } else {
      editor.chain().focus().setFontSize(val).run();
    }
  }

  function openLinkPopover(open: boolean) {
    setLinkOpen(open);
    if (open && editor) {
      setLinkUrl(editor.getAttributes('link').href || '');
    }
  }

  function confirmLink() {
    if (!editor) return;
    const url = linkUrl.trim();
    if (!url) {
      editor.chain().focus().unsetLink().run();
    } else {
      editor.chain().focus().extendMarkRange('link').setLink({ href: url, target: '_blank' }).run();
    }
    setLinkOpen(false);
  }

  const tableMenuItems = [
    {
      key: 'insert',
      icon: <TableOutlined />,
      label: '插入 3×3 表格',
      onClick: () => editor?.chain().focus().insertTable({ rows: 3, cols: 3, withHeaderRow: true }).run(),
    },
    ...(editor?.isActive('table')
      ? [
          { type: 'divider' as const, key: 'd1' },
          {
            key: 'addRowBefore',
            icon: <InsertRowAboveOutlined />,
            label: '上方插入行',
            onClick: () => editor?.chain().focus().addRowBefore().run(),
          },
          {
            key: 'addRowAfter',
            icon: <InsertRowBelowOutlined />,
            label: '下方插入行',
            onClick: () => editor?.chain().focus().addRowAfter().run(),
          },
          {
            key: 'addColBefore',
            icon: <InsertRowLeftOutlined />,
            label: '左侧插入列',
            onClick: () => editor?.chain().focus().addColumnBefore().run(),
          },
          {
            key: 'addColAfter',
            icon: <InsertRowRightOutlined />,
            label: '右侧插入列',
            onClick: () => editor?.chain().focus().addColumnAfter().run(),
          },
          { type: 'divider' as const, key: 'd2' },
          {
            key: 'delRow',
            label: '删除当前行',
            danger: true,
            onClick: () => editor?.chain().focus().deleteRow().run(),
          },
          {
            key: 'delCol',
            label: '删除当前列',
            danger: true,
            onClick: () => editor?.chain().focus().deleteColumn().run(),
          },
          {
            key: 'delTable',
            icon: <DeleteOutlined />,
            label: '删除表格',
            danger: true,
            onClick: () => editor?.chain().focus().deleteTable().run(),
          },
        ]
      : []),
  ];

  return (
    <div className={`fa-tiptap ${className || ''}`} style={style}>
      {!readOnly && (
        <div className="fa-tiptap-toolbar" role="toolbar" aria-label="富文本格式工具栏">
          <div className="fa-tiptap-group">
            <Tooltip title="撤销">
              <Button
                type="text"
                size="small"
                className="fa-tiptap-btn"
                aria-label="撤销"
                disabled={!editor?.can().undo()}
                icon={<UndoOutlined />}
                onClick={() => editor?.chain().focus().undo().run()}
              />
            </Tooltip>
            <Tooltip title="重做">
              <Button
                type="text"
                size="small"
                className="fa-tiptap-btn"
                aria-label="重做"
                disabled={!editor?.can().redo()}
                icon={<RedoOutlined />}
                onClick={() => editor?.chain().focus().redo().run()}
              />
            </Tooltip>
          </div>

          <div className="fa-tiptap-group">
            <Select
              size="small"
              className="fa-tiptap-select"
              style={{ width: 88 }}
              value={currentBlock}
              options={BLOCK_OPTIONS}
              onChange={applyBlock}
              aria-label="段落格式"
            />
            <Select
              size="small"
              className="fa-tiptap-select"
              style={{ width: 96 }}
              value={currentFontFamily}
              options={FONT_OPTIONS}
              onChange={applyFontFamily}
              aria-label="字体"
            />
            <Select
              size="small"
              className="fa-tiptap-select"
              style={{ width: 74 }}
              value={currentFontSize}
              options={FONT_SIZE_OPTIONS}
              onChange={applyFontSize}
              aria-label="字号"
            />
          </div>

          <div className="fa-tiptap-group">
            <Tooltip title="加粗">
              <Button
                type="text"
                size="small"
                aria-label="加粗"
                className={`fa-tiptap-btn${editor?.isActive('bold') ? ' is-active' : ''}`}
                icon={<BoldOutlined />}
                onClick={() => editor?.chain().focus().toggleBold().run()}
              />
            </Tooltip>
            <Tooltip title="斜体">
              <Button
                type="text"
                size="small"
                aria-label="斜体"
                className={`fa-tiptap-btn${editor?.isActive('italic') ? ' is-active' : ''}`}
                icon={<ItalicOutlined />}
                onClick={() => editor?.chain().focus().toggleItalic().run()}
              />
            </Tooltip>
            <Tooltip title="下划线">
              <Button
                type="text"
                size="small"
                aria-label="下划线"
                className={`fa-tiptap-btn${editor?.isActive('underline') ? ' is-active' : ''}`}
                icon={<UnderlineOutlined />}
                onClick={() => editor?.chain().focus().toggleUnderline().run()}
              />
            </Tooltip>
            <Tooltip title="删除线">
              <Button
                type="text"
                size="small"
                aria-label="删除线"
                className={`fa-tiptap-btn${editor?.isActive('strike') ? ' is-active' : ''}`}
                icon={<StrikethroughOutlined />}
                onClick={() => editor?.chain().focus().toggleStrike().run()}
              />
            </Tooltip>
            <Tooltip title="行内代码">
              <Button
                type="text"
                size="small"
                aria-label="行内代码"
                className={`fa-tiptap-btn${editor?.isActive('code') ? ' is-active' : ''}`}
                icon={<CodeOutlined />}
                onClick={() => editor?.chain().focus().toggleCode().run()}
              />
            </Tooltip>
            <Popover
              open={colorOpen}
              onOpenChange={setColorOpen}
              trigger="click"
              content={
                <div className="fa-tiptap-color-panel">
                  <div className="fa-tiptap-color-grid">
                    {TEXT_COLORS.map((hex) => (
                      <button
                        key={hex}
                        type="button"
                        className="fa-tiptap-color-dot"
                        style={{ backgroundColor: hex }}
                        aria-label={`颜色 ${hex}`}
                        onClick={() => {
                          editor?.chain().focus().setColor(hex).run();
                          setColorOpen(false);
                        }}
                      />
                    ))}
                  </div>
                  <Button
                    size="small"
                    block
                    onClick={() => {
                      editor?.chain().focus().unsetColor().run();
                      setColorOpen(false);
                    }}
                  >
                    恢复默认颜色
                  </Button>
                </div>
              }
            >
              <Tooltip title="文字颜色">
                <Button type="text" size="small" aria-label="文字颜色" className="fa-tiptap-btn" icon={<FontColorsOutlined />} />
              </Tooltip>
            </Popover>
          </div>

          <div className="fa-tiptap-group">
            <Tooltip title="左对齐">
              <Button
                type="text"
                size="small"
                aria-label="左对齐"
                className={`fa-tiptap-btn${editor?.isActive({ textAlign: 'left' }) ? ' is-active' : ''}`}
                icon={<AlignLeftOutlined />}
                onClick={() => editor?.chain().focus().setTextAlign('left').run()}
              />
            </Tooltip>
            <Tooltip title="居中对齐">
              <Button
                type="text"
                size="small"
                aria-label="居中对齐"
                className={`fa-tiptap-btn${editor?.isActive({ textAlign: 'center' }) ? ' is-active' : ''}`}
                icon={<AlignCenterOutlined />}
                onClick={() => editor?.chain().focus().setTextAlign('center').run()}
              />
            </Tooltip>
            <Tooltip title="右对齐">
              <Button
                type="text"
                size="small"
                aria-label="右对齐"
                className={`fa-tiptap-btn${editor?.isActive({ textAlign: 'right' }) ? ' is-active' : ''}`}
                icon={<AlignRightOutlined />}
                onClick={() => editor?.chain().focus().setTextAlign('right').run()}
              />
            </Tooltip>
            <Tooltip title="无序列表">
              <Button
                type="text"
                size="small"
                aria-label="无序列表"
                className={`fa-tiptap-btn${editor?.isActive('bulletList') ? ' is-active' : ''}`}
                icon={<UnorderedListOutlined />}
                onClick={() => editor?.chain().focus().toggleBulletList().run()}
              />
            </Tooltip>
            <Tooltip title="有序列表">
              <Button
                type="text"
                size="small"
                aria-label="有序列表"
                className={`fa-tiptap-btn${editor?.isActive('orderedList') ? ' is-active' : ''}`}
                icon={<OrderedListOutlined />}
                onClick={() => editor?.chain().focus().toggleOrderedList().run()}
              />
            </Tooltip>
            <Tooltip title="任务列表">
              <Button
                type="text"
                size="small"
                aria-label="任务列表"
                className={`fa-tiptap-btn${editor?.isActive('taskList') ? ' is-active' : ''}`}
                icon={<CheckSquareOutlined />}
                onClick={() => editor?.chain().focus().toggleTaskList().run()}
              />
            </Tooltip>
            <Tooltip title="引用块">
              <Button
                type="text"
                size="small"
                aria-label="引用块"
                className={`fa-tiptap-btn${editor?.isActive('blockquote') ? ' is-active' : ''}`}
                onClick={() => editor?.chain().focus().toggleBlockquote().run()}
              >
                &ldquo;
              </Button>
            </Tooltip>
          </div>

          <div className="fa-tiptap-group">
            <Popover
              open={linkOpen}
              onOpenChange={openLinkPopover}
              trigger="click"
              content={
                <div className="fa-tiptap-link-panel">
                  <Input
                    size="small"
                    placeholder="输入链接地址（https://...）"
                    value={linkUrl}
                    onChange={(e) => setLinkUrl(e.target.value)}
                    onPressEnter={confirmLink}
                  />
                  <div className="fa-tiptap-link-actions">
                    {editor?.isActive('link') && (
                      <Button
                        size="small"
                        danger
                        onClick={() => {
                          editor.chain().focus().unsetLink().run();
                          setLinkOpen(false);
                        }}
                      >
                        移除
                      </Button>
                    )}
                    <Button size="small" type="primary" onClick={confirmLink}>
                      确定
                    </Button>
                  </div>
                </div>
              }
            >
              <Tooltip title="插入链接">
                <Button
                  type="text"
                  size="small"
                  aria-label="插入链接"
                  className={`fa-tiptap-btn${editor?.isActive('link') ? ' is-active' : ''}`}
                  icon={<LinkOutlined />}
                />
              </Tooltip>
            </Popover>

            <Tooltip title="上传图片">
              <Button
                type="text"
                size="small"
                aria-label="上传图片"
                className="fa-tiptap-btn"
                icon={<PictureOutlined />}
                onClick={() => fileInputRef.current?.click()}
              />
            </Tooltip>

            <Dropdown menu={{ items: tableMenuItems }} trigger={['click']}>
              <Tooltip title="表格操作">
                <Button
                  type="text"
                  size="small"
                  aria-label="表格操作"
                  className={`fa-tiptap-btn${editor?.isActive('table') ? ' is-active' : ''}`}
                  icon={<TableOutlined />}
                />
              </Tooltip>
            </Dropdown>

            <Tooltip title="代码块">
              <Button
                type="text"
                size="small"
                aria-label="代码块"
                className={`fa-tiptap-btn${editor?.isActive('codeBlock') ? ' is-active' : ''}`}
                onClick={() => editor?.chain().focus().toggleCodeBlock().run()}
              >
                {'</>'}
              </Button>
            </Tooltip>

            <Tooltip title="分隔线">
              <Button
                type="text"
                size="small"
                aria-label="分隔线"
                className="fa-tiptap-btn"
                icon={<MinusOutlined />}
                onClick={() => editor?.chain().focus().setHorizontalRule().run()}
              />
            </Tooltip>
          </div>

          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            style={{ display: 'none' }}
            onChange={(e) => {
              const file = e.target.files?.[0];
              if (file && editor) {
                void uploadAndInsertImage(file, editor);
              }
              e.target.value = '';
            }}
          />
        </div>
      )}

      <div className="fa-tiptap-canvas">
        <EditorContent editor={editor} />
      </div>

      {showStatusBar && (
        <div className="fa-tiptap-statusbar">
          <span>富文本编辑模式</span>
          <span>{charCount} 字</span>
        </div>
      )}

      {loading && (
        <div className="fa-tiptap-loading">
          <Spin size="large" />
        </div>
      )}
    </div>
  );
});

export default BaseTiptap;
