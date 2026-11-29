/**
 * @name Button Filter
 * @author yBO
 * @version 1.0.0
 * @description Hides individual buttons completely: chat bar (gift, GIF, sticker, emoji, apps, …), channel header (threads, notifications, pins, member list, search, …), and a lot of other buttons.
 * @source https://github.com/aaskjer/BDPlugins/tree/main/ButtonFilter
 * @updateUrl https://raw.githubusercontent.com/aaskjer/BDPlugins/main/ButtonFilter/ButtonFilter.plugin.js
 */

const { React, Webpack, Webpack: { Filters }, Data, DOM, UI, ReactUtils } = BdApi,

	PLUGIN_ID = "ButtonFilter",
	//Settings of the plugin's earlier name are taken over once
	LEGACY_ID = "ChatButtonFilter",
	STYLE_ID = "ButtonFilterStyle",
	//Attribute we put on every discovered button so CSS can target it, independent of Discord's language
	ATTR = "data-bf-id",
	BUTTON_SELECTOR = "button, [role='button']",

	//Settings categories, in screen order: the left side from top to bottom, then the main area
	CATEGORIES = [
		{ id: "top", name: "Top Bar" },
		{ id: "servers", name: "Server List" },
		{ id: "channels", name: "Channel List" },
		{ id: "dms", name: "Direct Messages List" },
		{ id: "voice", name: "Voice Connected Panel (bottom left)" },
		{ id: "activity", name: "Game Panel (bottom left)" },
		{ id: "account", name: "User Panel (bottom left)" },
		{ id: "header", name: "Channel Header" },
		{ id: "chat", name: "Chat Bar" },
		{ id: "call", name: "Voice Call Screen" }
	],

	//Button bars whose buttons get discovered automatically, listed in the settings category
	//named by "category" (or by their own ID). Each bar tells its buttons apart in a way that is
	//the same in every language:
	//- by default, the React key Discord gives each button ("gift", "pins", …)
	//- signatures: a piece of text that only appears in the code of the component drawing that button
	//- byIcon: the name of the button's icon component ("ScreenArrowIcon", …); iconFallback: only if
	//  no signature matched
	//deep: the buttons sit in small groups instead of directly in the bar, so every button is looked at.
	//groups: those groups, hidden once all their buttons are (with hideWhenEmpty).
	//menuSelector: the arrow next to a button that opens its options gets the button's ID + "Menu".
	ZONES = [
		{
			id: "chat", prefix: "", labelFallback: true,
			selector: `[class*="channelTextArea"] [class^="buttons_"]`,
			order: ["gift", "gif", "sticker", "emoji", "expression", "appLauncher"]
		},
		{
			id: "header", prefix: "header:", labelFallback: false,
			selector: `[class^="upperContainer_"] > [class^="toolbar_"]`,
			order: ["header:browser", "header:notifications", "header:pins", "header:members"]
		},
		{
			id: "account", prefix: "account:", labelFallback: true, hideWhenEmpty: true, deep: true,
			selector: `[class^="panels_"] > [class^="container_"] > [class^="buttons_"]`,
			groups: [`[class*="audioButtonParent_"]`],
			signatures: {
				mute: "AUDIO_INPUT_BUTTON",
				deafen: "AUDIO_OUTPUT_BUTTON",
				settings: "webBuildOverride"
			},
			menuSelector: `[class*="buttonChevron_"]`,
			order: ["account:mute", "account:muteMenu", "account:deafen", "account:deafenMenu", "account:settings"]
		},
		{
			id: "voice", prefix: "voice:", labelFallback: true, hideWhenEmpty: true,
			selector: `[class^="panels_"] [class^="actionButtons_"]`,
			signatures: {
				camera: "VideoDeviceMenu",
				screenShare: "ManageStreamsMenu",
				activity: "VOICE_LAUNCHER",
				soundboard: "SoundboardRTCPanelButton"
			},
			order: ["voice:camera", "voice:screenShare", "voice:activity", "voice:soundboard"]
		},
		{
			id: "activity", prefix: "activity:", labelFallback: true, byIcon: true,
			selector: `[class*="activityPanel_"] [class^="actions_"]`,
			order: ["activity:ScreenArrowIcon"]
		},
		{
			//Control bar at the bottom of a voice call
			id: "call", prefix: "call:", labelFallback: true, iconFallback: true, hideWhenEmpty: true, deep: true,
			selector: `[class^="bottomControls_"]`,
			groups: [`[class*="attachedCaretButtonContainer_"]`, `[class^="buttonSection_"]`],
			signatures: {
				mic: `"unmute":"mute"`,
				camera: "VideoSlashIcon",
				screenShare: "ScreenDenyIcon",
				activity: "isActivityActive",
				soundboard: "ActionBarSoundboardButton",
				more: "MoreSettingsMenu",
				disconnect: ".disconnect()",
				popout: "WindowLaunchIcon",
				fullscreen: "FullscreenExitIcon"
			},
			menuSelector: `[class*="contextMenuNub_"]`,
			order: ["call:mic", "call:micMenu", "call:camera", "call:cameraMenu", "call:screenShare", "call:activity",
				"call:soundboard", "call:more", "call:disconnect", "call:popout", "call:fullscreen"]
		},
		{
			//Big buttons in the middle of a voice call while you're alone in it
			id: "callTile", category: "call", prefix: "callTile:", labelFallback: true, byIcon: true, hideWhenEmpty: true,
			selector: `[class*="singleUserRoot_"] > [class^="stack_"]`,
			order: ["callTile:UserPlusIcon", "callTile:AppsIcon"]
		}
	],

	//English names for the IDs we know. Other IDs get a name made from the ID itself;
	//only buttons found by their tooltip text show that text, in Discord's language.
	DEFAULT_NAMES = {
		"gift": "Send a Gift",
		"gif": "GIF",
		"sticker": "Sticker",
		"emoji": "Emoji",
		"expression": "Emoji (narrow window)",
		"appLauncher": "Apps",
		"header:browser": "Threads",
		"header:notifications": "Notification Settings",
		"header:pins": "Pinned Messages",
		"header:members": "Show/Hide Member List",
		"header:calls": "Start Voice/Video Call (DMs)",
		"header:invite": "Add Friends to DM",
		"header:profile": "Show User Profile (DMs)",
		"header:chat": "Chat (app DMs)",
		"header:safety_tools": "Safety Tools (DMs)",
		"header:thread-call": "Thread Voice Call",
		"header:summaries": "Summaries",
		"header:threads-overflow": "More Thread Options",
		"header:conversations": "Highlight Conversations",
		"header:conjure-close": "Close App",
		"header:app-channel-actions": "App Channel Actions",
		"header:game-invite-channel-learn-more": "Learn More (game invite channels)",
		"header:forum-onboarding": "Forum Guidelines",
		"header:live-indicator": "Stream Quality Indicator",
		"header:chat-spacer": "Show Chat (voice channels)",
		"account:mute": "Mute",
		"account:muteMenu": "Input Options (arrow next to Mute)",
		"account:deafen": "Deafen",
		"account:deafenMenu": "Output Options (arrow next to Deafen)",
		"account:settings": "User Settings",
		"voice:camera": "Camera",
		"voice:screenShare": "Share Your Screen",
		"voice:activity": "Start an Activity",
		"voice:soundboard": "Soundboard",
		"activity:ScreenArrowIcon": "Stream Game",
		"activity:ScreenXIcon": "Stop Streaming",
		"activity:GroupPlusIcon": "Invite to Game",
		"activity:DoorExitIcon": "Leave Activity",
		"activity:GameControllerIcon": "Game Controller",
		"call:mic": "Mute",
		"call:micMenu": "Microphone Options (arrow next to Mute)",
		"call:camera": "Camera",
		"call:cameraMenu": "Camera Options (arrow next to Camera)",
		"call:screenShare": "Share Your Screen",
		"call:activity": "Start an Activity",
		"call:soundboard": "Soundboard",
		"call:more": "More Options (…)",
		"call:disconnect": "Disconnect",
		"call:popout": "Pop Out",
		"call:fullscreen": "Full Screen",
		"call:UserPlusIcon": "Invite to Voice (small icon, left)",
		"call:GroupPlusIcon": "Invite to Voice (small icon, left)",
		"callTile:UserPlusIcon": "Invite to Voice (big button)",
		"callTile:AppsIcon": "Choose an Activity (big button)"
	},

	//Short explanations shown under a switch where its name alone isn't enough
	NOTES = {
		"header:calls": "Hides both the voice call and the video call button.",
		"expression": "Replaces GIF, Sticker and Emoji when the window is narrow.",
		"callTile:UserPlusIcon": "Shown in the middle of the call while you're alone in it.",
		"callTile:AppsIcon": "Shown in the middle of the call while you're alone in it."
	},

	//Buttons that aren't in a bar we scan: matched by language-independent markers first,
	//tooltip text (German + English) only as a fallback. category: where they're listed in the settings.
	FIXED_BUTTONS = [
		{
			id: "ui:back", name: "Back", category: "top", note: "Desktop app only.",
			selectors: [`[class*="backForwardButtons_"] [class*="back_"]`]
		},
		{
			id: "ui:forward", name: "Forward", category: "top", note: "Desktop app only.",
			selectors: [`[class*="backForwardButtons_"] [class*="forward_"]`]
		},
		{
			id: "ui:inbox", name: "Inbox", category: "top",
			selectors: [`[class^="trailing_"] > :has([data-jump-section="global"])`],
			labels: ["Posteingang", "Inbox"], labelScope: `[class^="trailing_"] > `
		},
		{
			id: "ui:help", name: "Help", category: "top",
			selectors: [`[class^="trailing_"] > a[href*="support.discord.com"]`],
			labels: ["Hilfe", "Help"], labelScope: `[class^="trailing_"] > `
		},
		{
			id: "ui:discover", name: "Discover", category: "servers",
			selectors: guildNavSelectors("guildsnav___guild-discover-button")
		},
		{
			id: "ui:addServer", name: "Add a Server", category: "servers",
			selectors: guildNavSelectors("guildsnav___create-join-button")
		},
		{
			id: "ui:invite", name: "Invite to Server", category: "channels", note: "Next to the server name.",
			selectors: [`header [class^="inviteButton_"]`],
			labels: ["Zu Server einladen", "Invite to Server"]
		},
		{
			id: "ui:boostGoal", name: "Boost Goal", category: "channels",
			selectors: [`nav [role="button"]:has(> [class^="contentContainer_"] [class*="boostCountText_"])`]
		},
		{
			id: "ui:voiceShowAll", name: "Show All (voice channels)", category: "channels",
			note: "While hidden, collapsed voice channels can't be expanded.",
			selectors: [`[class*="refreshVoiceChannelsButton_"]`]
		},
		{
			id: "ui:nitro", name: "Nitro Home", category: "dms",
			selectors: dmListSelectors("nitro")
		},
		{
			id: "ui:shop", name: "Shop", category: "dms",
			selectors: dmListSelectors("shop")
		},
		{
			id: "ui:quests", name: "Quests", category: "dms",
			selectors: dmListSelectors("quests")
		},
		{
			id: "ui:search", name: "Search", category: "header",
			selectors: [`[class^="upperContainer_"] > [class^="toolbar_"] > [class^="search_"]`]
		}
	],

	//Containers that are hidden too once all their buttons are, so no empty space is left
	CONTAINERS = [
		{ ids: ["ui:back", "ui:forward"], selector: `[class*="backForwardButtons_"]` }
	],

	//Old setting IDs that are now handled by the header zone
	MIGRATE = {
		"ui:threads": "header:browser",
		"ui:notifications": "header:notifications",
		"ui:pins": "header:pins",
		"ui:members": "header:members"
	};

function guildNavSelectors(listItemId) {
	const item = `[data-list-item-id="${listItemId}"]`;
	//Hide the whole list entry so no gap is left, and the button itself in case the wrapper changes
	return [`[data-list-id="guildsnav"] [class^="listItem_"]:has(${item})`, item];
}

function dmListSelectors(name) {
	//The ID looks like "private-channels-uid_11___shop"; the number in the middle can change
	const link = `a[data-list-item-id^="private-channels-"][data-list-item-id$="___${name}"]`;
	//Hide the whole list entry so no gap is left, and the link itself in case the wrapper changes
	return [`li:has(> [class^="interactive_"] > ${link})`, link];
}

const quote = value => `"${CSS.escape(value)}"`,
	labelSelector = label => `[aria-label=${quote(label)}]`,
	attrSelector = id => `[${ATTR}=${quote(id)}]`;

function fixedSelectors(button) {
	const byLabel = (button.labels ?? []).map(label =>
		button.labelScope ? `${button.labelScope}:has(${labelSelector(label)})` : labelSelector(label));
	return [...button.selectors, ...byLabel];
}

function zoneOf(id) {
	return ZONES.find(zone => zone.prefix && id.startsWith(zone.prefix)) ?? ZONES[0];
}

//An English name made from the ID ("safety_tools" → "Safety Tools", "GroupPlusIcon" → "Group Plus").
//Null for IDs made from tooltip text, which only exist in Discord's language.
function nameFromId(id) {
	const name = id.slice(zoneOf(id).prefix.length);
	if (!name || name.startsWith("label:"))
		return null;
	return name.replace(/Icon$/, "")
		.replace(/([a-z])([A-Z])/g, "$1 $2")
		.replace(/[-_/]+/g, " ")
		.replace(/\b\w/g, char => char.toUpperCase());
}

//Load a setting, taking it over from the old plugin name if this one has none yet
function load(key) {
	let value = Data.load(PLUGIN_ID, key);
	if (value === undefined) {
		value = Data.load(LEGACY_ID, key);
		if (value !== undefined)
			Data.save(PLUGIN_ID, key, value);
	}
	return value;
}

function getFiber(el) {
	const fiber = ReactUtils?.getInternalInstance?.(el);
	if (fiber)
		return fiber;
	const fiberKey = Object.keys(el).find(k => k.startsWith("__reactFiber$"));
	return fiberKey ? el[fiberKey] : null;
}

//Source code of a component (plain, memo or forwardRef), cached because it never changes
const sources = new WeakMap();
function sourceOf(type) {
	const fn = typeof type === "function" ? type : type?.render ?? type?.type?.render ?? type?.type;
	if (typeof fn !== "function")
		return "";

	if (!sources.has(fn)) {
		let source = "";
		try {
			source = Function.prototype.toString.call(fn);
		}
		catch { }
		sources.set(fn, source);
	}
	return sources.get(fn);
}

//React keys between the button and its bar, e.g. "gift".
//Index or channel-ID keys change between channels, so they're useless as an ID.
function idByKey(el, container) {
	const keys = [];
	for (let fiber = getFiber(el), depth = 0; fiber && depth < 50; depth++, fiber = fiber.return) {
		if (fiber.stateNode === container)
			return keys.length && !keys.every(k => /^\d+$/.test(k)) ? keys.reverse().join("/") : null;
		if (fiber.key != null)
			keys.push(String(fiber.key));
	}
	return null;
}

//The first component between the button and its bar whose code contains one of the signatures
function idBySignature(el, container, signatures) {
	for (let fiber = getFiber(el), depth = 0; fiber && depth < 60; depth++, fiber = fiber.return) {
		if (fiber.stateNode === container)
			break;
		const source = sourceOf(fiber.type);
		if (source)
			for (const [id, text] of Object.entries(signatures))
				if (source.includes(text))
					return id;
	}
	return null;
}

//Discord's icon components keep their names ("ScreenArrowIcon"), even in the minified app
function idByIcon(el) {
	for (const svg of el.querySelectorAll("svg"))
		for (let fiber = getFiber(svg), depth = 0; fiber && depth < 5; depth++, fiber = fiber.return) {
			const name = typeof fiber.type === "function" ? fiber.type.displayName ?? fiber.type.name : null;
			if (name && /Icon$/.test(name))
				return name;
		}
	return null;
}


module.exports = class ButtonFilter {

	start() {
		//IDs of buttons the user switched off
		this.disabled = new Set((load("disabled") ?? []).map(id => MIGRATE[id] ?? id));
		Data.save(PLUGIN_ID, "disabled", [...this.disabled]);
		//Every button we've discovered so far: { id: tooltip text }
		this.known = load("known") ?? {};
		//Extra tooltip texts typed in by the user
		this.custom = load("custom") ?? "";
		//Which settings categories are expanded: { categoryId: shown }
		this.drawers = Data.load(PLUGIN_ID, "drawers") ?? {};

		this.updateStyle();

		this.zoneSelectors = Object.fromEntries(ZONES.map(zone => [zone.id, zone.selector]));
		//Discord's class module for the chat bar, if BetterDiscord can find it
		const chatClass = Webpack.getModule(Filters.byKeys("buttons", "inner"))?.buttons?.split(" ")[0];
		if (chatClass)
			this.zoneSelectors.chat = `.${chatClass}`;

		this.scan();

		//Discord re-renders these bars all the time; tag new buttons as they appear
		this.observer = new MutationObserver(() => this.scheduleScan());
		this.observer.observe(document.body, { childList: true, subtree: true });
	}

	stop() {
		this.observer?.disconnect();
		this.observer = null;

		if (this.scanFrame)
			cancelAnimationFrame(this.scanFrame);
		this.scanFrame = null;

		DOM.removeStyle(STYLE_ID);
		document.querySelectorAll(`[${ATTR}]`).forEach(el => el.removeAttribute(ATTR));
	}

	getSettingsPanel() {
		//Pick up whatever is on screen right now
		this.scan();

		const textStyle = { color: "var(--text-default, var(--text-normal, #dbdee1))", marginBottom: "16px", lineHeight: "1.4" },
			drawers = this.drawers ?? {},
			//Collapsed until opened once, so the list stays short
			category = (id, name, settings) => ({ type: "category", id, name, collapsible: true, shown: drawers[id] ?? false, settings }),
			toggle = (id, name, note) => ({ type: "switch", id, name, note: note ?? "", value: !this.disabled.has(id) }),
			settings = [];

		for (const { id: categoryId, name: categoryName } of CATEGORIES) {
			const toggles = [];

			for (const zone of ZONES.filter(zone => (zone.category ?? zone.id) === categoryId)) {
				const ids = new Set([...zone.order, ...Object.keys(this.known ?? {}).filter(id => zoneOf(id) === zone)]),
					rank = id => zone.order.includes(id) ? zone.order.indexOf(id) : zone.order.length;

				toggles.push(...[...ids]
					.map(id => ({ id, name: DEFAULT_NAMES[id] ?? nameFromId(id) ?? this.known[id] ?? id }))
					.sort((a, b) => rank(a.id) - rank(b.id) || a.name.localeCompare(b.name))
					.map(({ id, name }) => toggle(id, name, NOTES[id] ?? (nameFromId(id) ? null : "Recognized by its tooltip text."))));
			}

			for (const button of FIXED_BUTTONS)
				if (button.category === categoryId)
					toggles.push(toggle(button.id, button.name, button.note));

			if (toggles.length)
				settings.push(category(`cat:${categoryId}`, categoryName, toggles));
		}

		settings.push(category("cat:custom", "Custom Buttons", [{
			type: "text", id: "custom", name: "Tooltip Texts",
			note: "Any button whose tooltip matches exactly is hidden. Separate multiple with commas.",
			placeholder: "e.g. Shop, Quests",
			value: this.custom ?? ""
		}]));

		return React.createElement("div", null,
			React.createElement("div", { style: textStyle },
				"Switch a button off to hide it completely. Categories are sorted by where they are on screen. Buttons Discord only shows sometimes (e.g. in DMs or calls) are added to their category once they have been on screen."),
			UI.buildSettingsPanel({
				settings,
				onChange: (category, id, value) => {
					if (id === "custom")
						this.setCustom(value);
					else
						this.setVisible(id, value);
				},
				//Remember which categories are collapsed
				getDrawerState: (id, shownByDefault) => this.drawers?.[id] ?? shownByDefault,
				onDrawerToggle: (id, shown) => this.setDrawer(id, shown)
			})
		);
	}

	setVisible(id, visible) {
		if (visible)
			this.disabled.delete(id);
		else
			this.disabled.add(id);

		Data.save(PLUGIN_ID, "disabled", [...this.disabled]);
		this.updateStyle();
	}

	setCustom(text) {
		this.custom = String(text ?? "");
		Data.save(PLUGIN_ID, "custom", this.custom);
		this.updateStyle();
	}

	setDrawer(id, shown) {
		this.drawers = { ...this.drawers, [id]: !!shown };
		Data.save(PLUGIN_ID, "drawers", this.drawers);
	}

	customLabels() {
		return (this.custom ?? "").split(",").map(label => label.trim()).filter(Boolean);
	}

	//Hide everything with one stylesheet; survives React re-renders.
	//One rule per selector, so a single selector Discord doesn't like can't break the others.
	updateStyle() {
		const selectors = [];

		for (const id of this.disabled)
			if (!id.startsWith("ui:"))
				selectors.push(attrSelector(id));

		for (const button of FIXED_BUTTONS)
			if (this.disabled.has(button.id))
				selectors.push(...fixedSelectors(button));

		for (const container of CONTAINERS)
			if (container.ids.every(id => this.disabled.has(id)))
				selectors.push(container.selector);

		//A bar (or a group in it) with nothing but hidden buttons left is hidden as well
		for (const zone of ZONES) {
			if (!zone.hideWhenEmpty)
				continue;
			const hidden = [...this.disabled].filter(id => zoneOf(id) === zone).map(attrSelector).join(", ");
			if (!hidden)
				continue;
			if (zone.deep) {
				const visibleButton = `:is(${BUTTON_SELECTOR}):not(${hidden})`;
				selectors.push(`${zone.selector}:not(:has(${visibleButton}))`);
				for (const group of zone.groups ?? [])
					selectors.push(`${zone.selector} ${group}:not(:has(${visibleButton}))`);
			}
			else
				selectors.push(`${zone.selector}:not(:has(> :not(${hidden})))`);
		}

		for (const label of this.customLabels())
			selectors.push(labelSelector(label));

		DOM.removeStyle(STYLE_ID);
		if (selectors.length)
			DOM.addStyle(STYLE_ID, selectors.map(selector => `${selector} { display: none !important; }`).join("\n"));
	}

	//At most one scan per frame, no matter how many DOM mutations happen
	scheduleScan() {
		if (this.scanFrame)
			return;

		this.scanFrame = requestAnimationFrame(() => {
			this.scanFrame = null;
			this.scan();
		});
	}

	//Give every button in every known bar a stable ID attribute.
	//Already tagged buttons are checked again, because React may reuse an element for a different
	//button (e.g. "Stream Game" turning into "Stop Streaming").
	scan() {
		if (!this.zoneSelectors)
			return;

		let changed = false;

		for (const zone of ZONES)
			for (const container of document.querySelectorAll(this.zoneSelectors[zone.id]))
				for (const el of zone.deep ? container.querySelectorAll(BUTTON_SELECTOR) : container.children) {
					//Skip wrappers that aren't actually buttons
					if (!el.matches(BUTTON_SELECTOR) && !el.querySelector(BUTTON_SELECTOR))
						continue;

					const id = this.getButtonId(el, container, zone);
					if (!id) {
						el.removeAttribute(ATTR);
						continue;
					}

					if (el.getAttribute(ATTR) !== id)
						el.setAttribute(ATTR, id);

					const label = this.getLabel(el) ?? id;
					if (this.known[id] !== label) {
						this.known[id] = label;
						changed = true;
					}
				}

		if (changed)
			Data.save(PLUGIN_ID, "known", this.known);
	}

	getButtonId(el, container, zone) {
		let id = zone.signatures ? idBySignature(el, container, zone.signatures) : null;
		if (!id && (zone.byIcon || zone.iconFallback))
			id = idByIcon(el);
		if (!id && !zone.signatures && !zone.byIcon)
			id = idByKey(el, container);
		if (id) {
			//The options arrow lives in the same component as its button
			if (zone.menuSelector && (el.matches(zone.menuSelector) || /^Chevron/.test(idByIcon(el) ?? "")))
				id += "Menu";
			return zone.prefix + id;
		}

		//Last resort: the tooltip text, which depends on Discord's language
		if (!zone.labelFallback)
			return null;

		const label = this.getLabel(el);
		return label ? `${zone.prefix}label:${label}` : null;
	}

	getLabel(el) {
		const target = el.matches("[aria-label]") ? el : el.querySelector("[aria-label]");
		return target?.getAttribute("aria-label")?.trim() || null;
	}
}
