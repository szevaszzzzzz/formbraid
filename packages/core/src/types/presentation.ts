// 标签、节点状态与全表显示设置

export type Device = 'desktop' | 'mobile';

export interface LabelSettings {
  position?: 'start' | 'top';
  align?: 'start' | 'center' | 'end';

  /** 标签宽度，单位为像素。 */
  width?: number;
}

export interface NodeLabel extends LabelSettings {
  text: string;
  help?: string;
}

export interface NodeState {
  visible?: boolean;
  readOnly?: boolean;
  disabled?: boolean;
}

export interface FormSettings {
  label?: LabelSettings;
  /** 全表控件尺寸；默认保留组件原有尺寸，密度另行控制字段间距。 */
  size?: 'sm' | 'default' | 'lg';
  density?: 'comfortable' | 'compact';
  responsive?: {
    mobileBreakpoint?: number;
  };
}
