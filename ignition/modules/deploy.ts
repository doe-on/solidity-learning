import { buildModule } from "@nomicfoundation/hardhat-ignition/modules";

export default buildModule("MyTokenDeploy", (m) => {
  // manager1 = 배포 계정, manager2/3 = 내 MetaMask 추가 계정 (ignition/parameters.json)
  const deployer = m.getAccount(0);
  const manager2 = m.getParameter<string>("manager2");
  const manager3 = m.getParameter<string>("manager3");

  const myTokenC = m.contract("MyToken", ["MyToken", "MT", 18, 100]);

  const tinyBankC = m.contract("TinyBank", [
    myTokenC,
    [deployer, manager2, manager3],
  ]);

  m.call(myTokenC, "setManager", [tinyBankC]);

  return { myTokenC, tinyBankC };
});
