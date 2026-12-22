---
title: "Deterministic Systems, Probabilistic Parts"
date: 2026-12-21
tags: ["ai", "detection-eng"]
excerpt: "Ask an LLM about the same alert twice and you can get two different answers. Here's where to put the model, what to wrap around it, and the mistakes to watch for."
readTime: 4
draft: false
---

If you put an LLM in your alert pipeline, sooner or later it will look at the same alert twice and give you two different answers. That's annoying in a chatbot. It's a real problem when one of those answers closes the ticket.

I've spent a lot of time on automated response, and I still think LLMs belong in it. They're good at reading messy alerts and summarizing what happened. I just don't want one making the final call on anything that touches production.

So this post is about where to put the LLM, what to wrap around it, and the mistakes I'd watch for.

## Turning the temperature down only gets you so far

The first thing most people try is setting temperature to 0. Temperature controls how much randomness goes into picking each token, so at 0 the model should always take its top choice and give you the same output.

In practice it often doesn't. [Thinking Machines Lab](https://thinkingmachines.ai/blog/defeating-nondeterminism-in-llm-inference/) sent the same prompt to a model 1,000 times at temperature 0 and got 80 different responses. The cause was batching. Your request gets grouped with other people's, the group size changes with server load, and that shifts the math enough to occasionally change a word.

They did fix it, but on infrastructure they controlled. If you're calling someone else's API, you can't. I'd still set it to 0 where the API lets you, since less noise is better. But a model that gives you the same wrong answer every time isn't much of an improvement.

## Put the LLM in a box

What works better is limiting what the model is able to do in the first place. It reads the alert and picks from a short list of labels: benign, suspicious, or unsure. Regular code takes it from there.

<div class="fig-wide"><svg viewBox="0 0 760 316" role="img" aria-label="An alert goes to the LLM, which picks one label. Plain code checks the label and the policy, then either closes the alert or sends it to a human. Timeouts, refusals and bad output also go to a human." style="display:block;width:100%;font-family:var(--mono)" font-size="13"><defs><marker id="det-arrow" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="6" markerHeight="6" orient="auto"><path d="M0 0L10 5L0 10z" fill="var(--fg-3)"/></marker></defs><rect x="384" y="26" width="368" height="280" rx="6" fill="var(--bg-2)" stroke="var(--line)"/><text x="400" y="49" text-anchor="start" font-size="11" fill="var(--fg-2)">plain code, same answer every time</text><g fill="none" stroke="var(--fg-3)" stroke-width="1.25"><path d="M172 100H210" marker-end="url(#det-arrow)"/><path d="M360 100H398" marker-end="url(#det-arrow)"/><path d="M548 100H586" marker-end="url(#det-arrow)"/><path d="M286 136V260H398" marker-end="url(#det-arrow)"/><path d="M440 136V230" marker-end="url(#det-arrow)"/><path d="M620 136V174H516V230" marker-end="url(#det-arrow)"/><path d="M700 136V230" marker-end="url(#det-arrow)"/></g><rect x="24" y="64" width="148" height="72" rx="6" fill="var(--bg)" stroke="var(--fg-3)" stroke-width="1.25"/><text x="98" y="96" text-anchor="middle" font-weight="600" fill="var(--fg)">Alert</text><text x="98" y="116" text-anchor="middle" font-size="11" fill="var(--fg-2)">untrusted text</text><rect x="212" y="64" width="148" height="72" rx="6" fill="var(--bg)" stroke="var(--accent)" stroke-width="2"/><text x="286" y="96" text-anchor="middle" font-weight="600" fill="var(--fg)">LLM</text><text x="286" y="116" text-anchor="middle" font-size="11" fill="var(--fg-2)">picks one label</text><rect x="400" y="64" width="148" height="72" rx="6" fill="var(--bg)" stroke="var(--fg-3)" stroke-width="1.25"/><text x="474" y="96" text-anchor="middle" font-weight="600" fill="var(--fg)">Schema check</text><text x="474" y="116" text-anchor="middle" font-size="11" fill="var(--fg-2)">known labels</text><rect x="588" y="64" width="148" height="72" rx="6" fill="var(--bg)" stroke="var(--fg-3)" stroke-width="1.25"/><text x="662" y="96" text-anchor="middle" font-weight="600" fill="var(--fg)">Policy check</text><text x="662" y="116" text-anchor="middle" font-size="11" fill="var(--fg-2)">your own data</text><rect x="400" y="232" width="148" height="56" rx="6" fill="var(--bg)" stroke="var(--fg-3)" stroke-width="1.25"/><text x="474" y="265" text-anchor="middle" font-weight="600" fill="var(--fg)">Send to human</text><rect x="588" y="232" width="148" height="56" rx="6" fill="var(--bg)" stroke="var(--fg-3)" stroke-width="1.25"/><text x="662" y="265" text-anchor="middle" font-weight="600" fill="var(--fg)">Close alert</text><text x="278" y="204" text-anchor="end" font-size="11" fill="var(--fg-2)">timeout or refusal</text><text x="446" y="204" text-anchor="start" font-size="11" fill="var(--fg-2)">bad output</text><text x="568" y="167" text-anchor="middle" font-size="11" fill="var(--fg-2)">not allowed</text><text x="692" y="204" text-anchor="end" font-size="11" fill="var(--fg-2)">allowed</text></svg></div><div class="fig-tall"><svg viewBox="0 -1 340 458" role="img" aria-label="An alert goes to the LLM, which picks one label. Plain code checks the label and the policy, then either closes the alert or sends it to a human. Timeouts, refusals and bad output also go to a human." font-size="13"><defs><marker id="det-arrow-t" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="6" markerHeight="6" orient="auto"><path d="M0 0L10 5L0 10z" fill="var(--fg-3)"/></marker></defs><g fill="none" stroke="var(--fg-3)" stroke-width="1.25"><path d="M80 60V92" marker-end="url(#det-arrow-t)"/><path d="M80 154V206" marker-end="url(#det-arrow-t)"/><path d="M80 268V300" marker-end="url(#det-arrow-t)"/><path d="M80 362V394" marker-end="url(#det-arrow-t)"/><path d="M154 124H288V300" marker-end="url(#det-arrow-t)"/><path d="M154 238H262V300" marker-end="url(#det-arrow-t)"/><path d="M154 332H202" marker-end="url(#det-arrow-t)"/></g><rect x="6" y="0" width="148" height="60" rx="6" fill="var(--bg)" stroke="var(--fg-3)" stroke-width="1.25"/><text x="80" y="27" text-anchor="middle" font-weight="600" fill="var(--fg)">Alert</text><text x="80" y="45" text-anchor="middle" font-size="11.5" fill="var(--fg-2)">untrusted text</text><rect x="6" y="94" width="148" height="60" rx="6" fill="var(--bg)" stroke="var(--accent)" stroke-width="2"/><text x="80" y="121" text-anchor="middle" font-weight="600" fill="var(--fg)">LLM</text><text x="80" y="139" text-anchor="middle" font-size="11.5" fill="var(--fg-2)">picks one label</text><rect x="6" y="208" width="148" height="60" rx="6" fill="var(--bg)" stroke="var(--fg-3)" stroke-width="1.25"/><text x="80" y="235" text-anchor="middle" font-weight="600" fill="var(--fg)">Schema check</text><text x="80" y="253" text-anchor="middle" font-size="11.5" fill="var(--fg-2)">known labels</text><rect x="6" y="302" width="148" height="60" rx="6" fill="var(--bg)" stroke="var(--fg-3)" stroke-width="1.25"/><text x="80" y="329" text-anchor="middle" font-weight="600" fill="var(--fg)">Policy check</text><text x="80" y="347" text-anchor="middle" font-size="11.5" fill="var(--fg-2)">your own data</text><rect x="6" y="396" width="148" height="60" rx="6" fill="var(--bg)" stroke="var(--fg-3)" stroke-width="1.25"/><text x="80" y="431" text-anchor="middle" font-weight="600" fill="var(--fg)">Close alert</text><rect x="204" y="302" width="130" height="60" rx="6" fill="var(--bg)" stroke="var(--fg-3)" stroke-width="1.25"/><text x="269" y="337" text-anchor="middle" font-weight="600" fill="var(--fg)">Send to human</text><text x="164" y="116" text-anchor="start" font-size="11" fill="var(--fg-2)">timeout or refusal</text><text x="164" y="230" text-anchor="start" font-size="11" fill="var(--fg-2)">bad output</text><text x="204" y="380" text-anchor="start" font-size="11" fill="var(--fg-2)">if not allowed</text><text x="90" y="382" text-anchor="start" font-size="11" fill="var(--fg-2)">allowed</text></svg></div>

If the model times out, refuses, or returns something that isn't on the list, the alert goes to a person.

The policy check is the part I care about most, and it's boring on purpose:

```python
def decide(verdict, facts):
    if facts["privileged_user"] or facts["severity"] >= 3:
        return "escalate"
    if verdict == "benign" and facts["known_device"]:
        return "close"
    return "escalate"
```

The facts come from your asset inventory and identity provider, not from the model. An attacker can talk the model into saying "benign" and an alert on an admin account still goes to a human.

I tested a slightly fuller version of this by swapping the model for a script that returned junk: random verdicts, refusals, timeouts, fake actions. After 100,000 rounds it never closed an alert the policy didn't allow.

It did still flip, though. The same low-risk alert, sent 1,000 times, got closed 100 times and escalated 900. The fix was to save the first decision and reuse it whenever that exact alert comes back. If you change the model, the prompt, or the policy, you throw out the saved answer and decide again.

## Where this goes wrong

The big one is putting your rules in the prompt. Writing "never disable an admin account" in a system prompt feels like a control, but the model can ignore it. If it matters, it goes in code.

Close behind is trusting output because it parsed. Valid JSON only tells you the format is right. The same goes for confidence scores: a model saying it's 95% sure doesn't mean it's right 95% of the time, so check that against real cases before you auto-close on it.

People also forget that logs are attacker-controlled. Someone can put instructions in a user agent or an email subject, and your model will read them. Adding a second LLM to check the first one helps a little, but the same trick may work on both.

Then there's the operational stuff. Decide what happens when the API is down, because if a timeout closes the alert, somebody will figure out how to cause timeouts. Pin your model version, and treat an upgrade like a change to a detection rule: rerun your old incidents before it ships.

And sometimes you don't need an LLM. If a regex does the job, use the regex.

## Before you turn it on

Assume the model gives you the worst answer it's allowed to give, and work out what happens next. In the example above, it wrongly closes a low-severity alert for a regular user on a device we already know. I'm fine with that, as long as someone is spot-checking the closed ones.

If the worst case is that it locks out every admin in the company, a better prompt won't save you. Take that action away from it.
