import { forwardRef, useId, useImperativeHandle, useState } from 'react';
import type { ForwardedRef } from 'react';
import type { Diagnostic } from '@formbraid/core';
import type { FormRendererHandle, FormRendererProps } from './types/renderer';
import { createRendererInstance } from './state/instance';
import { rendererError } from './shared/diagnostics';
import type { RendererInstance } from './types/instance';
import { fieldError, repeaterError } from './state/errors';
import { useDevice } from './state/use-device';
import { useRenderer } from './state/use-renderer';
import { NodesView } from './components/nodes-view';
import { PortalContainer } from './ui/portal-container';

function ConfigurationErrors({ errors }: { errors: Diagnostic[] }) {
  return <div className="formbraid formbraid-renderer formbraid-configuration-error" role="alert">
    <p>表单配置无法加载</p>
    <ul>{errors.map((error, index) => <li key={index}>{error.message}<small>{JSON.stringify(error.path)}</small></li>)}</ul>
  </div>;
}

function Renderer({ instance, props, forwardedRef }: {
  instance: RendererInstance; props: FormRendererProps; forwardedRef: ForwardedRef<FormRendererHandle>;
}) {
  const [root, setRoot] = useState<HTMLDivElement | null>(null);
  const [portal, setPortal] = useState<HTMLDivElement | null>(null);
  const device = useDevice(root, props.device, instance.schema.settings?.responsive?.mobileBreakpoint ?? 768);
  const controller = useRenderer(instance, props, device);
  const prefix = useId();
  const unplacedErrors = controller.errors.filter(error => !controller.fields.some(field => field.state.visible[device] && fieldError(error, field)) &&
    !instance.repeaters.some(entry => entry.state.visible[device] && repeaterError(error, entry)));
  useImperativeHandle(forwardedRef, () => controller.handle, [controller.handle]);
  return (
    <div ref={setRoot} className={`formbraid formbraid-renderer ${props.className ?? ''}`} style={props.style}
      data-device={device} data-mode={props.mode ?? 'edit'} data-density={instance.schema.settings?.density ?? 'comfortable'}>
      <PortalContainer.Provider value={portal}>
        {instance.schema.nodes.length === 0 && <p className="formbraid-empty-form">当前表单没有字段。</p>}
        <div className="formbraid-node-list"><NodesView nodes={instance.schema.nodes} instance={instance} controller={controller}
          prefix={prefix} device={device} readOnly={props.mode === 'readOnly'} /></div>
        {unplacedErrors.length > 0 && <div className="formbraid-field-error" role="alert">
          {unplacedErrors.map((error, index) => <p key={index}>{error.message}</p>)}
        </div>}
        <div ref={setPortal} className="formbraid-portal" />
      </PortalContainer.Provider>
    </div>
  );
}

/** Schema、字段定义和 initialValues 只在本实例首次挂载时读取。切换表单请更换 key。 */
export const FormRenderer = forwardRef<FormRendererHandle, FormRendererProps>(function FormRenderer(props, ref) {
  const [created] = useState(() => createRendererInstance(props));
  if (props.mode !== undefined && props.mode !== 'edit' && props.mode !== 'readOnly') {
    return <ConfigurationErrors errors={[rendererError('renderer.options', 'mode 仅支持 edit / readOnly。', ['options', 'mode'])]} />;
  }
  if (props.device !== undefined && !['auto', 'desktop', 'mobile'].includes(props.device)) {
    return <ConfigurationErrors errors={[rendererError('renderer.options', 'device 仅支持 auto / desktop / mobile。', ['options', 'device'])]} />;
  }
  if (created.instance === null) return <ConfigurationErrors errors={created.errors} />;
  return <Renderer instance={created.instance} props={props} forwardedRef={ref} />;
});
