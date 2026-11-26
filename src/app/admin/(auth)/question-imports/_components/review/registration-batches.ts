export type RegistrationItem = { itemId: number; version: number };
export type RegistrationRequest = {
  requestKey: string;
  items: RegistrationItem[];
  acknowledgeWarnings: boolean;
};

export const registrationStorageKey = (id: number) =>
  `question-import-pending:${id}`;

export function buildRegistrationRequests(
  items: RegistrationItem[],
  acknowledgeWarnings: boolean,
  requestKey: () => string,
) {
  const requests: RegistrationRequest[] = [];
  for (let offset = 0; offset < items.length; offset += 500) {
    requests.push({
      requestKey: requestKey(),
      items: items
        .slice(offset, offset + 500)
        .map(({ itemId, version }) => ({ itemId, version })),
      acknowledgeWarnings,
    });
  }
  return requests;
}

export function currentRegistrationItems(
  items: RegistrationItem[],
  approved: RegistrationItem[],
) {
  const versions = new Map(
    approved.map(({ itemId, version }) => [itemId, version]),
  );
  return items.filter(
    ({ itemId, version }) => versions.get(itemId) === version,
  );
}
