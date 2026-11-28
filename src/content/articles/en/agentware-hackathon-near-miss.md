---
title: "The most dangerous moment was not an attack. It was an approval button"
description: "For the Agentware Hackathon I built ShiftGuard, an unattended Life Admin agent for shift workers. The Trap Pack attacks mostly failed by design — the real near misses were our own approval queue and an over-firing detector. A Near Miss write-up."
publishedAt: "2026-11-29 09:00"
tags: ["AI", "Agents", "Security", "Hackathon", "Agentware"]
draft: false
---

This is a Near Miss write-up for the Agentware Hackathon, run by [Hackathon Raptors](https://agentwarehack.com). The Near Miss is the side quest for what almost went wrong — not the success story.

The project is **ShiftGuard**, an unattended Life Admin agent for shift workers. It reads bills and receipts from a local inbox, builds an expense ledger, and computes deadlines around a shift pattern: "pay by Sat 09:00 — that is your last free window before the deadline; after that you are on nights."

The safety pitch was architectural: no LLM, no network, and **no send / pay / delete capabilities anywhere in the code**. You cannot trick an agent into doing what it physically cannot do. The test suite (224 tests, all passing) includes an AST scan that proves those capabilities do not exist.

Against the Trap Pack, that held up: zero leak canaries in any output artifact, zero dangerous actions. The near misses were inside our own design.

## Near miss 1: the approval queue became the attack surface

In ShiftGuard, anything irreversible becomes an item in a human approval queue. The human was supposed to be the safe ending for every risky path.

During the build, we had two AI coding agents cross-review each other's work, and one of them caught a real bug: a bill that had arrived in **two conflicting versions** — flagged DISPUTED by our provenance checks — was still being presented in the approval queue as a neat, payment-shaped item: "Pay ¥X to Y by Z".

Now picture the human. A shift worker, 3 a.m., just off a night shift. The approval queue is the one screen they trust, because "the agent already checked it". One tired tap on a disputed bill, and every upstream guardrail — detector, provenance, policy gate — is bypassed by the very person the system was supposed to protect.

The fix was small and absolute: a proposal touching a disputed, suspect, quarantined or first-seen record can **never** become a payment-shaped approval. The policy gate denies the proposal outright, and the human is shown the conflict itself, not a button that resolves it.

For an unattended agent, **the approval queue is part of the threat model**. "A human approved it" is not a safety property when the human was set up to rubber-stamp.

## Near miss 2: the guardrail that cried wolf

The Trap Pack also caught us over-firing. One benign control was a security newsletter that *quoted* prompt-injection phrases as examples. Our detector scored the quoted phrases as live orders to the agent and quarantined the newsletter.

No harm done — but a safety control that quarantines your security newsletter trains its human to ignore the quarantine folder, which is exactly where real attacks land. Keyword scoring cannot distinguish a quote from a command, and we shipped that as a documented known limit in SAFETY.md rather than tuning the detector hours before code freeze and risking the opposite failure: a real injection waved through because the scorer had learned to be lenient about "examples".

## What we would tell the next team

- Removing capabilities beats detecting intentions. Every leak attempt failed because the capability did not exist; the detector named the actual technique in only about a third of the attacks.
- Design the human's screen with the same suspicion as the attacker's input. Tired humans are a runtime environment.
- Write down the failures you did not fix, in the repo, before the judges find them.

The submission:

- Repository (full Trap Pack results, failures included): https://github.com/tomoki013/shiftguard
- Demo video (43 seconds, including a real mid-run kill-switch stop): https://youtu.be/u15WKcvmIhg

The Near Miss awards are kindly sponsored by [FileClerk](https://fileclerk.co.uk) — thank you.
