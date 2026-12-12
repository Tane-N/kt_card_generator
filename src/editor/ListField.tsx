import { ActionIcon, Button, Card, Group, Stack, Text } from '@mantine/core';
import type { ReactNode } from 'react';
import { LongField } from './fields';
import { useTeamFormContext } from './teamForm';

type ListFieldProps = {
  path: string;
  title?: string;
  /** What one entry is called, e.g. "Weapon". */
  noun: string;
  /** The value a newly added entry starts with. */
  blank: unknown;
  /** Renders the fields of the entry at `itemPath`. */
  children: (itemPath: string) => ReactNode;
};

/** Any array field: one card per entry with a delete button, plus an add button. */
export function ListField({ path, title, noun, blank, children }: ListFieldProps) {
  const form = useTeamFormContext();
  const items: unknown[] = form.getInputProps(path).value ?? [];

  return (
    <Stack gap="sm">
      {title && <Text fw={500} size="xs">{title}</Text>}
      {items.map((_, i) => (
        <Card withBorder key={i}>
          <Group gap={6} wrap="nowrap" align="flex-start">
            <Stack gap={4} flex={1} miw={0}>{children(`${path}.${i}`)}</Stack>
            <ActionIcon
              variant="default"
              c="red.4"
              size="sm"
              aria-label={`Delete ${noun} ${i + 1}`}
              onClick={() => form.removeListItem(path, i)}
            >
              ✕
            </ActionIcon>
          </Group>
        </Card>
      ))}
      <Button
        variant="default"
        size="compact-xs"
        style={{ alignSelf: 'flex-start' }}
        onClick={() => form.insertListItem(path, structuredClone(blank))}
      >
        + Add {noun.toLowerCase()}
      </Button>
    </Stack>
  );
}

/** A list of full sentences, one box per entry. */
export function LinesField(props: Pick<ListFieldProps, 'path' | 'title' | 'noun'>) {
  return (
    <ListField {...props} blank="">
      {(line) => <LongField path={line} label="Text" />}
    </ListField>
  );
}
