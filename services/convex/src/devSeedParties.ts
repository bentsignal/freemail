import type { DemoMessage } from "./devSeedFixtures";

export function getDemoParties(fixture: DemoMessage, ownerAddress: string) {
  const owner = {
    address: ownerAddress,
    name: fixture.recipientName ?? "Shawn",
  };
  return fixture.sent
    ? { owner, receiver: fixture.from, sender: owner }
    : { owner, receiver: owner, sender: fixture.from };
}

export function createSearchText(fixture: DemoMessage, recipient: string) {
  return [fixture.from.name, fixture.from.address, recipient, fixture.subject]
    .filter(Boolean)
    .join(" ")
    .toLowerCase();
}

export function formatAddress(address: DemoMessage["from"]) {
  return address.name
    ? `${address.name} <${address.address}>`
    : address.address;
}
