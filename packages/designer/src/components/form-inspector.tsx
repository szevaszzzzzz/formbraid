import type { FormSettings, LabelSettings } from '@formbraid/core';
import type { DesignerController } from '../state/use-designer';
import { DraftProperty, RadioProperty } from './property-controls';

/** 全表默认值由 Schema 持有；节点明确配置的标签属性优先。 */
export function FormInspector({ designer }: { designer: DesignerController }) {
  const settings = designer.schema!.settings ?? {};
  const label = settings.label ?? {};
  function setting<Key extends keyof FormSettings>(key: Key, value: FormSettings[Key]) {
    return designer.updateSettings(current => {
      const next = { ...current };
      if (value === undefined) delete next[key]; else next[key] = value;
      return next;
    });
  }
  function labelSetting<Key extends keyof LabelSettings>(key: Key, value: LabelSettings[Key]) {
    return designer.updateSettings(current => {
      const next = { ...current.label };
      if (value === undefined) delete next[key]; else next[key] = value;
      return { ...current, label: next };
    });
  }
  return <div className="formbraid-designer-property-groups">
    <section className="formbraid-designer-stack" aria-label="标签布局">
      <h3 className="formbraid-designer-property-heading">标签布局</h3>
      <RadioProperty label="标签位置" value={label.position ?? 'start'} allowUnset={false}
        options={[{ label: '左侧', value: 'start' }, { label: '上方', value: 'top' }]}
        onChange={value => labelSetting('position', value as LabelSettings['position'])} />
      <RadioProperty label="标签对齐" value={label.align ?? 'start'} allowUnset={false}
        options={[{ label: '起始', value: 'start' }, { label: '居中', value: 'center' }, { label: '末尾', value: 'end' }]}
        onChange={value => labelSetting('align', value as LabelSettings['align'])} />
      {(label.position ?? 'start') === 'start' && <DraftProperty label="标签宽度" kind="number" value={label.width}
        unit="px" placeholder="默认 100" onChange={value => labelSetting('width', value as number | undefined)} />}
      <p className="formbraid-designer-note">左侧标签默认宽 100px；移动端自动改为上方。单个组件的标签配置优先。</p>
    </section>
    <section className="formbraid-designer-stack" aria-label="字段外观">
      <h3 className="formbraid-designer-property-heading">字段外观</h3>
      <RadioProperty label="组件大小" value={settings.size ?? 'default'} allowUnset={false}
        options={[{ label: '小', value: 'sm' }, { label: '默认', value: 'default' }, { label: '大', value: 'lg' }]}
        onChange={value => setting('size', value as FormSettings['size'])} />
      <RadioProperty label="字段间距" value={settings.density ?? 'comfortable'} allowUnset={false}
        options={[{ label: '舒适', value: 'comfortable' }, { label: '紧凑', value: 'compact' }]}
        onChange={value => setting('density', value as FormSettings['density'])} />
    </section>
  </div>;
}
