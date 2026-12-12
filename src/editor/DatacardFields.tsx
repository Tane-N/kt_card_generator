import { LongField, TextField } from './fields';

export function DatacardFields({ path }: { path: string }) {
  return (
    <>
      <TextField path={`${path}.name`} label="Name" />
      <LongField path={`${path}.flavorText`} label="Flavor text" />
      <LongField path={`${path}.description`} label="Description" />
    </>
  );
}
