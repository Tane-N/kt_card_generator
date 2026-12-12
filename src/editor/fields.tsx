import {
  NumberInput, Select, TagsInput, Textarea, TextInput,
  type NumberInputProps, type SelectProps, type TagsInputProps, type TextareaProps, type TextInputProps,
} from '@mantine/core';
import { useTeamFormContext } from './teamForm';

// Mantine inputs bound to a form path such as "units.0.name". Any other prop is passed through.

type Bound<InputProps> = InputProps & { path: string };

const useFieldProps = (path: string) => useTeamFormContext().getInputProps(path);

export function TextField({ path, ...props }: Bound<TextInputProps>) {
  return <TextInput {...props} {...useFieldProps(path)} />;
}

/** Text that grows with its content. */
export function LongField({ path, ...props }: Bound<TextareaProps>) {
  return <Textarea autosize minRows={1} {...props} {...useFieldProps(path)} />;
}

export function NumberField({ path, ...props }: Bound<NumberInputProps>) {
  return <NumberInput min={0} allowDecimal={false} {...props} {...useFieldProps(path)} />;
}

/** A D6 target such as "3+". */
export function RollField(props: Bound<NumberInputProps>) {
  return <NumberField min={1} max={6} suffix="+" {...props} />;
}

export function SelectField({ path, ...props }: Bound<SelectProps<string>>) {
  return <Select {...props} {...useFieldProps(path)} />;
}

/** Short string arrays: Enter adds an entry, × removes it. */
export function TagsField({ path, ...props }: Bound<TagsInputProps>) {
  return <TagsInput placeholder="Type and press Enter" {...props} {...useFieldProps(path)} />;
}
