import React, {
  forwardRef,
  useImperativeHandle,
  useMemo,
  useRef,
  SyntheticEvent,
} from 'react';
import {
  Platform,
  requireNativeComponent,
  ViewStyle,
  StyleProp,
  UIManager,
  findNodeHandle,
} from 'react-native';
import type { Float } from 'react-native/Libraries/Types/CodegenTypes';

const ComponentName = 'RNPDFEditorView';

const DEFAULT_OPTIONS = {
  drawLine: {
    color: '#555555',
    width: 10 as Float,
  },
  icons: {
    unselectedColor: '#FFFFFF',
    undoRedoColor: '#FFFFFF',
  },
};

export interface PDFEditorOptions {
  files: string[];
  drawLine?: {
    color?: string;
    width?: Float;
  };
  icons?: {
    unselectedColor?: string;
    undoRedoColor?: string;
  };
}

// A document that produced no file on save, and the step that failed.
// iOS only; Android always reports an empty list.
export interface PDFSaveFailure {
  id: number;
  type: 'pdf' | 'image';
  step: 'load' | 'render' | 'serialize' | 'parse' | 'write';
}

// A file the editor could not open. `encrypted`: it needs a password to open.
// `unreadable`: any other failure. `error` is the native exception class, for
// diagnostics. Android only; iOS does not report load failures yet.
export interface PDFLoadFailure {
  reason: 'encrypted' | 'unreadable';
  error: string;
}

interface RNComponentProps {
  style: StyleProp<ViewStyle>;
  options: PDFEditorOptions;
  onSavePDF?: (url: string[] | null, failures: PDFSaveFailure[]) => void;
  // Fires whenever the set of pages that would be saved changes (documents
  // loaded/appended, or a page's skip-checkbox toggled). `selectedCount` is the
  // aggregate number of included pages across every document, so a value of 0
  // means the user has excluded every page in every document.
  onSelectionChange?: (selectedCount: number) => void;
  // Fires after loading `options.files` when some of them could not be
  // opened; the editor shows the rest. `loadedCount` is the number of files it
  // did open, so 0 means the editor is empty.
  onLoadError?: (failures: PDFLoadFailure[], loadedCount: number) => void;
}

interface ExtRef {
  undoAction(): void;
  clearAction(): void;
  cancelEditAction(): void;
  saveAction(): void;
  setEditMode(isEdit: boolean): void;
}

interface RNComponentManagerProps extends Omit<
  RNComponentProps,
  'onSavePDF' | 'onSelectionChange' | 'onLoadError'
> {
  onSavePDF(event: SyntheticEvent): void;
  onPageSelectionChange(event: SyntheticEvent): void;
  onLoadError(event: SyntheticEvent): void;
}

const RNComponentViewManager =
  requireNativeComponent<RNComponentManagerProps>(ComponentName);
type PDFEVRef = React.ComponentRef<typeof RNComponentViewManager>;

export const PDFEditorView = forwardRef<ExtRef, RNComponentProps>(
  (
    { onSavePDF, onSelectionChange, onLoadError, options, ...props },
    extRef
  ) => {
    const mergedOptions = useMemo(
      () => ({
        ...DEFAULT_OPTIONS,
        ...options,
        drawLine: {
          ...DEFAULT_OPTIONS.drawLine,
          ...(options.drawLine ?? {}),
        },
        icons: {
          ...DEFAULT_OPTIONS.icons,
          ...(options.icons ?? {}),
        },
      }),
      [options]
    );
    useImperativeHandle(extRef, () => ({
      undoAction,
      clearAction,
      cancelEditAction,
      saveAction,
      setEditMode,
    }));
    const componentRef = useRef<PDFEVRef>(null);

    const setEditMode = (isEdit: boolean) => {
      if (componentRef && componentRef.current) {
        UIManager.dispatchViewManagerCommand(
          findNodeHandle(componentRef.current),
          Platform.OS === 'ios'
            ? (UIManager.getViewManagerConfig(ComponentName).Commands
                .setEditMode as number)
            : 'setEditMode',
          [isEdit]
        );
      }
    };

    const undoAction = () => {
      if (componentRef && componentRef.current) {
        UIManager.dispatchViewManagerCommand(
          findNodeHandle(componentRef.current),
          Platform.OS === 'ios'
            ? (UIManager.getViewManagerConfig(ComponentName).Commands
                .undoAction as number)
            : 'undoAction',
          []
        );
      }
    };

    const clearAction = () => {
      if (componentRef && componentRef.current) {
        UIManager.dispatchViewManagerCommand(
          findNodeHandle(componentRef.current),
          Platform.OS === 'ios'
            ? (UIManager.getViewManagerConfig(ComponentName).Commands
                .clearAction as number)
            : 'clearAction',
          []
        );
      }
    };

    const cancelEditAction = () => {
      if (componentRef && componentRef.current) {
        UIManager.dispatchViewManagerCommand(
          findNodeHandle(componentRef.current),
          Platform.OS === 'ios'
            ? (UIManager.getViewManagerConfig(ComponentName).Commands
                .cancelEditAction as number)
            : 'cancelEditAction',
          []
        );
      }
    };

    const saveAction = () => {
      if (componentRef && componentRef.current) {
        UIManager.dispatchViewManagerCommand(
          findNodeHandle(componentRef.current),
          Platform.OS === 'ios'
            ? (UIManager.getViewManagerConfig(ComponentName).Commands
                .saveAction as number)
            : 'saveAction',
          []
        );
      }
    };

    const getURLs = (nativeEvent: {
      url?: string[] | null;
    }): string[] | null => {
      const value = nativeEvent.url;
      return Array.isArray(value) ? value : null;
    };

    const getFailures = (nativeEvent: {
      failures?: PDFSaveFailure[];
    }): PDFSaveFailure[] => {
      const value = nativeEvent.failures;
      return Array.isArray(value) ? value : [];
    };

    const getSelectedCount = (nativeEvent: { count?: number }): number => {
      const value = nativeEvent.count;
      return typeof value === 'number' ? value : 0;
    };

    return (
      <RNComponentViewManager
        ref={componentRef}
        options={mergedOptions}
        onSavePDF={(event: SyntheticEvent) => {
          const nativeEvent = event.nativeEvent as {
            url?: string[] | null;
            failures?: PDFSaveFailure[];
          };
          onSavePDF?.(getURLs(nativeEvent), getFailures(nativeEvent));
        }}
        onPageSelectionChange={(event: SyntheticEvent) =>
          onSelectionChange?.(
            getSelectedCount(event.nativeEvent as { count?: number })
          )
        }
        onLoadError={(event: SyntheticEvent) => {
          const { failures, loadedCount } = event.nativeEvent as {
            failures?: PDFLoadFailure[];
            loadedCount?: number;
          };
          onLoadError?.(
            Array.isArray(failures) ? failures : [],
            typeof loadedCount === 'number' ? loadedCount : 0
          );
        }}
        {...props}
      />
    );
  }
);
