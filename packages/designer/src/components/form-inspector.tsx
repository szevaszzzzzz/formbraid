import type { FormSettings, LabelSettings } from '@myformbraid/core';
import type { DesignerController } from '../state/use-designer';
import { PropertySection } from './property-layout';
import { DraftProperty, SegmentedProperty } from './property-controls';
import { RulesSection } from './rules-editor';

/** 全表默认值由 Schema 持有；节点明确配置的标签属性优先。 */
export function FormInspector({ designer }: { designer: DesignerController }) {
  const settings = designer.schema!.settings ?? {};
  const label = settings.label ?? {};
  function setting<Key extends keyof FormSettings>(key: Key, value: FormSettings[Key], mergeKey?: string) {
    return designer.updateSettings(current => {
      const next = { ...current };
      if (value === undefined) delete next[key]; else next[key] = value;
      return next;
    }, mergeKey);
  }
  function labelSetting<Key extends keyof LabelSettings>(key: Key, value: LabelSettings[Key], mergeKey?: string) {
    return designer.updateSettings(current => {
      const next = { ...current.label };
      if (value === undefined) delete next[key]; else next[key] = value;
      return { ...current, label: next };
    }, mergeKey);
  }
  return <div key={designer.inspectorEpoch} className="formbraid-designer-property-groups">
    <PropertySection title="标签布局">
      <SegmentedProperty label="标签位置" value={label.position ?? 'start'} allowUnset={false}
        options={[{ label: '左侧', value: 'start' }, { label: '上方', value: 'top' }]}
        onChange={value => labelSetting('position', value as LabelSettings['position'])} />
      <SegmentedProperty label="标签对齐" value={label.align ?? 'start'} allowUnset={false}
        options={[{ label: '起始', value: 'start' }, { label: '居中', value: 'center' }, { label: '末尾', value: 'end' }]}
        onChange={value => labelSetting('align', value as LabelSettings['align'])} />
      {(label.position ?? 'start') === 'start' && <DraftProperty label="标签宽度" kind="number" value={label.width}
        unit="px" placeholder="默认 100" onChange={value => labelSetting('width', value as number | undefined, 'form:label.width')} />}
      <p className="formbraid-designer-note">移动端自动使用上方标签；组件可单独覆盖布局。</p>
    </PropertySection>
    <PropertySection title="字段外观">
      <SegmentedProperty label="组件大小" value={settings.size ?? 'default'} allowUnset={false}
        options={[{ label: '小', value: 'sm' }, { label: '默认', value: 'default' }, { label: '大', value: 'lg' }]}
        onChange={value => setting('size', value as FormSettings['size'])} />
      <SegmentedProperty label="字段间距" value={settings.density ?? 'comfortable'} allowUnset={false}
        options={[{ label: '舒适', value: 'comfortable' }, { label: '紧凑', value: 'compact' }]}
        onChange={value => setting('density', value as FormSettings['density'])} />
    </PropertySection>
    <RulesSection designer={designer} />
  </div>;
}
