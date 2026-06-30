import { describe, expect, it } from "vitest";
import { IntentInterpreter } from "../core/IntentInterpreter.js";

describe("IntentInterpreter", () => {
	it("maps pointer and keyboard intents to semantic event contracts", () => {
		const interpreter = new IntentInterpreter();

		const select = interpreter.interpretPointer({
			intent: "selectCard",
			tokenId: "token-1",
			missionId: "mission-1",
		});
		const move = interpreter.interpretKeyboard({
			intent: "moveCard",
			tokenId: "token-1",
			fromZoneId: "mixed",
			toZoneId: "prepare",
			missionId: "mission-1",
		});

		expect(select).toEqual({
			type: "card:select",
			payload: {
				source: "pointer",
				tokenId: "token-1",
				fromZoneId: undefined,
				toZoneId: undefined,
				missionId: "mission-1",
				unitId: undefined,
				phaseId: undefined,
				analogyId: undefined,
			},
		});
		expect(move).toEqual({
			type: "card:move",
			payload: {
				source: "keyboard",
				tokenId: "token-1",
				fromZoneId: "mixed",
				toZoneId: "prepare",
				missionId: "mission-1",
				unitId: undefined,
				phaseId: undefined,
				analogyId: undefined,
			},
		});
	});

	it("supports intent map overrides and throws on unknown learner intents", () => {
		const interpreter = new IntentInterpreter({
			eventTypes: { customAction: "custom:event" },
		});

		const custom = interpreter.interpretControl({ intent: "customAction" });
		expect(custom.type).toBe("custom:event");
		expect(custom.payload.source).toBe("control");

		expect(() => interpreter.interpretControl({ intent: "missing" })).toThrow(
			"Unknown learner intent: missing",
		);
	});
});
