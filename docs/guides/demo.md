# Try the alert-flow demo

The [interactive demo](https://oncall.quachuoitrenmay.com/demo) runs a simulated incident in your browser. You can see which contact gets paged next and how an acknowledgement changes the timeline without starting Docker or connecting a bot.

1. Select **firing** and fire the alert. Watch the first notification go to the primary responder.
2. Let the clock advance five simulated minutes for the secondary contact and ten for the group chat. The group-chat step repeats every ten simulated minutes, up to 50 additional times.
3. Press **Ack** on the message. Escalation stops. Press **Resolve** to close the incident.
4. Reset, then select **flood** to see ten alerts with one fingerprint become a single incident. The **resolved** payload demonstrates the path that closes a group.

The speed and pause controls affect only the simulated clock. To observe the real queue, Go handlers, Step Functions execution and Telegram callback locally, follow the [quickstart](quickstart.md).
