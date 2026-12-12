import { Alert, Button, Container, Group, List, Stack, Tabs, Title } from '@mantine/core';
import { blankDatacard, blankTeam, blankUnit } from '../model/blanks';
import { datacardSections } from '../model/datacards';
import { DatacardFields } from './DatacardFields';
import { TagsField, TextField } from './fields';
import { FilePickerButton } from './FilePickerButton';
import { ListField } from './ListField';
import { OperativesField } from './OperativesField';
import { SampleTeamLink } from './SampleTeamLink';
import { TeamFormProvider, useTeamForm } from './teamForm';
import { UnitFields } from './UnitFields';
import { useTeamFile } from './useTeamFile';

export function TeamEditor() {
  const form = useTeamForm({ initialValues: blankTeam });
  const { problems, exporting, load, save, exportPdf } = useTeamFile(form);

  return (
    <TeamFormProvider form={form}>
      <Container size="md" py="xs">
        <Stack gap={6}>
          <Group justify="space-between">
            <Title order={3}>KT Card Generator</Title>
            <Group>
              <SampleTeamLink />
              <FilePickerButton label="Load JSON" accept="application/json" onPick={load} />
              <Button onClick={save}>Save JSON</Button>
              <Button color="orange" onClick={exportPdf} loading={exporting}>Export PDF</Button>
            </Group>
          </Group>

          {problems.length > 0 && (
            <Alert color="red" title="Needs attention">
              <List size="sm">{problems.map((problem) => <List.Item key={problem}>{problem}</List.Item>)}</List>
            </Alert>
          )}

          <TextField path="teamName" label="Team name" />
          <TagsField path="archetypes" label="Archetypes" />
          <OperativesField path="operatives" />
          <TeamTabs />
        </Stack>
      </Container>
    </TeamFormProvider>
  );
}

function TeamTabs() {
  return (
    <Tabs defaultValue="units" mt="sm">
      <Tabs.List mb={6}>
        <Tabs.Tab value="units">Units</Tabs.Tab>
        {datacardSections.map(({ key, title }) => <Tabs.Tab key={key} value={key}>{title}</Tabs.Tab>)}
      </Tabs.List>

      <Tabs.Panel value="units">
        <ListField path="units" noun="Unit" blank={blankUnit}>
          {(unit) => <UnitFields path={unit} />}
        </ListField>
      </Tabs.Panel>

      {datacardSections.map(({ key, type, noun }) => (
        <Tabs.Panel key={key} value={key}>
          <ListField path={key} noun={noun} blank={blankDatacard(type)}>
            {(card) => <DatacardFields path={card} />}
          </ListField>
        </Tabs.Panel>
      ))}
    </Tabs>
  );
}
