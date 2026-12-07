# PRD: Deployment approval queue

**Owner:** Ground portal product team
**Status:** Ready for design and build

## Problem

Software and content deployments that need an airline's sign-off sit in the general deployments list. Approvers (an airline's IFE manager or content lead) have to open each one to find out what's in it, which aircraft it targets and when it goes out. Approvals get missed, and scheduled dates slip.

## Goal

Give approvers one place to see everything waiting on them, understand each deployment in a few seconds, and approve it or send it back without leaving the page.

## Requirements

1. Add an **Approvals** tab to the Deployments page, showing only deployments with status `awaiting_approval`, with a count on the tab.
2. Each row shows: deployment name and type, who requested it, the scheduled date, how many days until it's scheduled, the target aircraft count and the package size.
3. Rows due within 7 days are marked as due soon.
4. Selecting a row opens a details panel beside the table with:
   - the requester's notes,
   - scheduled date, package size, item count and approver,
   - a fleet strip of the target aircraft, grouped by aircraft type.
5. The panel has two actions: **Approve** and **Request changes**. Request changes needs a short reason before it can be sent.
6. After an action, the deployment leaves the queue and a confirmation line appears at the top of the panel area ("Approved: <name>" or "Changes requested: <name>").
7. When the queue is empty, show "No deployments are waiting for approval".

## Out of scope

- Multi-step approval chains.
- Email or Slack notifications.

## Notes for the build

- Use the existing design system components and the `useDeployments` and `useFleet` hooks.
- The approve and request-changes calls don't exist in the SDK yet. Add them to the SDK and mark the endpoints for the platform team to confirm.
