import hre from "hardhat";
import { expect } from "chai";
import { DECIMALS, MINTING_AMOUNT } from "./constant";
import { MyToken, TinyBank } from "../typechain-types";
import { HardhatEthersSigner } from "@nomicfoundation/hardhat-ethers/signers";

describe("UI features (faucet, currentReward)", () => {
  let signers: HardhatEthersSigner[];
  let myTokenC: MyToken;
  let tinyBankC: TinyBank;
  beforeEach(async () => {
    signers = await hre.ethers.getSigners();
    myTokenC = await hre.ethers.deployContract("MyToken", [
      "MyToken",
      "MT",
      DECIMALS,
      MINTING_AMOUNT,
    ]);
    tinyBankC = await hre.ethers.deployContract("TinyBank", [
      await myTokenC.getAddress(),
      [signers[2].address, signers[3].address, signers[4].address],
    ]);
    await myTokenC.setManager(await tinyBankC.getAddress());
  });

  it("faucet should mint the requested amount to the caller", async () => {
    const amount = hre.ethers.parseUnits("100", DECIMALS);
    const caller = signers[5];
    await (await myTokenC.connect(caller).faucet(amount)).wait();
    expect(await myTokenC.balanceOf(caller.address)).equal(amount);
    expect(await myTokenC.totalSupply()).equal(
      MINTING_AMOUNT * 10n ** DECIMALS + amount
    );
  });

  it("currentReward should be 0 when nothing is staked", async () => {
    expect(await tinyBankC.currentReward(signers[0].address)).equal(0n);
  });

  it("currentReward should grow by 1MT per block and match the minted reward", async () => {
    const staker = signers[0];
    const stakeAmount = hre.ethers.parseUnits("50", DECIMALS);
    await (
      await myTokenC.approve(await tinyBankC.getAddress(), stakeAmount)
    ).wait();
    await (await tinyBankC.stake(stakeAmount)).wait();
    expect(await tinyBankC.currentReward(staker.address)).equal(0n);

    await hre.network.provider.send("hardhat_mine", ["0x5"]);
    const oneMT = hre.ethers.parseUnits("1", DECIMALS);
    expect(await tinyBankC.currentReward(staker.address)).equal(5n * oneMT);

    const before = await myTokenC.balanceOf(staker.address);
    await (await tinyBankC.withdraw(stakeAmount)).wait();
    const after = await myTokenC.balanceOf(staker.address);
    expect(after - before).equal(stakeAmount + 6n * oneMT);
  });
});
