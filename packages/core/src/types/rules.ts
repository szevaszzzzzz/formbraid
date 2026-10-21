import type { JsonPrimitive } from './data';

// 联动声明

export type RuleCondition =
  | {
      fieldId: string;
      operator: 'equals' | 'notEquals';
      value: JsonPrimitive;
    }
  | {
      fieldId: string;
      operator: 'isEmpty';
    };

export interface RuleEffect {
  visible?: boolean;
  required?: boolean;
  readOnly?: boolean;
}

export interface FormRule {
  id: string;
  when: RuleCondition;
  targets: string[];
  then: RuleEffect;
  else?: RuleEffect;
}
