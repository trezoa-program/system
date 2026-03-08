import { AccountRole, generateKeyPairSigner, lamports } from '@trezoa/kit';
import { expect, it } from 'vitest';
import { getTransferSolInstruction, parseTransferSolInstruction } from '../src';
import { createClient } from './_setup';

it('transfers TRZ from one account to another', async () => {
    // Given a source account with 3 TRZ and a destination account with no TRZ.
    const client = await createClient();
    const [source, destination] = await Promise.all([
        generateKeyPairSigner(),
        generateKeyPairSigner().then(signer => signer.address),
    ]);
    await client.airdrop(source.address, lamports(3_000_000_000n));

    // When the source account transfers 1 TRZ to the destination account.
    await client.system.instructions.transferSol({ source, destination, amount: 1_000_000_000 }).sendTransaction();

    // Then the source account now has exactly 2 TRZ.
    const { value: sourceBalance } = await client.rpc.getBalance(source.address, { commitment: 'confirmed' }).send();
    expect(sourceBalance).toBe(lamports(2_000_000_000n));

    // And the destination account has exactly 1 TRZ.
    const { value: destinationBalance } = await client.rpc.getBalance(destination, { commitment: 'confirmed' }).send();
    expect(destinationBalance).toBe(lamports(1_000_000_000n));
});

it('parses the accounts and the data of an existing transfer TRZ instruction', async () => {
    // Given a transfer TRZ instruction with the following accounts and data.
    const source = await generateKeyPairSigner();
    const destination = (await generateKeyPairSigner()).address;
    const transferSol = getTransferSolInstruction({
        source,
        destination,
        amount: 1_000_000_000,
    });

    // When we parse this instruction.
    const parsedTransferSol = parseTransferSolInstruction(transferSol);

    // Then we expect the following accounts and data.
    expect(parsedTransferSol.accounts.source.address).toBe(source.address);
    expect(parsedTransferSol.accounts.source.role).toBe(AccountRole.WRITABLE_SIGNER);
    expect(parsedTransferSol.accounts.source.signer).toBe(source);
    expect(parsedTransferSol.accounts.destination.address).toBe(destination);
    expect(parsedTransferSol.accounts.destination.role).toBe(AccountRole.WRITABLE);
    expect(parsedTransferSol.data.amount).toBe(1_000_000_000n);
    expect(parsedTransferSol.programAddress).toBe('11111111111111111111111111111111');
});
