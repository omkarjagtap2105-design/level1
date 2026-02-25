import React, { useState, useEffect } from "react";
import "./style.css";
import * as StellarSdk from "stellar-sdk";
import {
  isConnected,
  requestAccess,
  getAddress,
  signTransaction,
} from "@stellar/freighter-api";

const server = new StellarSdk.Horizon.Server(
  "https://horizon-testnet.stellar.org"
);

export default function App() {
  const [wallet, setWallet] = useState("");
  const [balance, setBalance] = useState("0");
  const [recipient, setRecipient] = useState("");
  const [amount, setAmount] = useState("");
  const [status, setStatus] = useState("");

  // Connect Wallet
  const connectWallet = async () => {
    const connected = await isConnected();
    if (!connected) {
      setStatus("Freighter not installed!");
      return;
    }

    await requestAccess();
    const address = await getAddress();
    setWallet(address);
    fetchBalance(address);
  };

  // Disconnect
  const disconnectWallet = () => {
    setWallet("");
    setBalance("0");
    setStatus("Disconnected");
  };

  // Fetch Balance
  const fetchBalance = async (address) => {
    try {
      const account = await server.loadAccount(address);
      const xlmBalance = account.balances.find(
        (b) => b.asset_type === "native"
      ).balance;
      setBalance(parseFloat(xlmBalance).toFixed(4));
    } catch (err) {
      setStatus("Error fetching balance");
    }
  };

  // Send Transaction
  const sendPayment = async () => {
    try {
      setStatus("Processing transaction...");

      const sourceAccount = await server.loadAccount(wallet);
      const fee = await server.fetchBaseFee();

      const transaction = new StellarSdk.TransactionBuilder(sourceAccount, {
        fee,
        networkPassphrase: StellarSdk.Networks.TESTNET,
      })
        .addOperation(
          StellarSdk.Operation.payment({
            destination: recipient,
            asset: StellarSdk.Asset.native(),
            amount: amount,
          })
        )
        .setTimeout(30)
        .build();

      const signedTx = await signTransaction(transaction.toXDR(), {
        networkPassphrase: StellarSdk.Networks.TESTNET,
      });

      const tx = StellarSdk.TransactionBuilder.fromXDR(
        signedTx,
        StellarSdk.Networks.TESTNET
      );

      const result = await server.submitTransaction(tx);

      setStatus(
        "Success! Tx Hash: " + result.hash
      );

      fetchBalance(wallet);
    } catch (err) {
      console.error(err);
      setStatus("Transaction Failed ❌");
    }
  };

  return (
    <div className="app">
      <h1>🚀 Stellar Testnet Payment dApp</h1>

      {!wallet ? (
        <button className="btn" onClick={connectWallet}>
          Connect Freighter Wallet
        </button>
      ) : (
        <>
          <div className="card">
            <p><strong>Wallet:</strong> {wallet}</p>
            <p><strong>Balance:</strong> {balance} XLM</p>
            <button className="disconnect" onClick={disconnectWallet}>
              Disconnect
            </button>
          </div>

          <div className="card">
            <input
              type="text"
              placeholder="Recipient Address"
              value={recipient}
              onChange={(e) => setRecipient(e.target.value)}
            />
            <input
              type="number"
              placeholder="Amount (XLM)"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
            />
            <button className="btn" onClick={sendPayment}>
              Send XLM
            </button>
          </div>
        </>
      )}

      {status && <div className="status">{status}</div>}
    </div>
  );
}