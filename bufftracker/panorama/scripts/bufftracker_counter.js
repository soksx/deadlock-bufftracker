// Buff Tracker, counting half: runs in the layout of the HUD's ModifierMessages panel, which exists for the whole
// match. Other mods (CompLock's HUD++) delete the stat panel while it is closed, so nothing can be counted there.
// The totals are kept on this panel as an attribute, where bufftracker.js reads them.
"use strict";

const DEBUG = false;
const TAG = "[BuffTracker]";
const TOTALS_ATTRIBUTE = "BuffTrackerTotals";
// Permanent buff types from statues, urn, mid-boss and Violet's sketches. Only these are counted.
const GROUPS = [
    {
        title: "#CitadelCategoryWeapon",
        cssClass: "Weapon",
        stats: [
            "#MODIFIER_VALUE_WEAPON_POWER_label",
            "#MODIFIER_VALUE_FIRE_RATE_label",
            "#MODIFIER_VALUE_AMMO_CLIP_SIZE_PERCENT_label"
        ]
    },
    {
        title: "#CitadelCategoryArmor",
        cssClass: "Vitality",
        stats: [
            "#MODIFIER_VALUE_HEALTH_MAX_label",
            "#MODIFIER_VALUE_BULLET_ARMOR_DAMAGE_RESIST_label",
            "#MODIFIER_VALUE_TECH_RESIST_label",
            "#MODIFIER_VALUE_MOVEMENT_SPEED_MAX_label",
            "#MODIFIER_VALUE_HEAL_AMP_CAST_PERCENT_label"
        ]
    },
    {
        title: "#CitadelCategoryTech",
        cssClass: "Spirit",
        stats: [
            "#MODIFIER_VALUE_TECH_POWER_label",
            "#MODIFIER_VALUE_COOLDOWN_REDUCTION_PERCENTAGE_label",
            "#MODIFIER_VALUE_TECH_RANGE_PERCENT_label"
        ]
    }
];
// The game's "<name>_permanent_pickup_label" sentences and the stat each one is about.
const PICKUPS = {
    wp: "#MODIFIER_VALUE_WEAPON_POWER_label",
    firerate: "#MODIFIER_VALUE_FIRE_RATE_label",
    ammo: "#MODIFIER_VALUE_AMMO_CLIP_SIZE_PERCENT_label",
    hp: "#MODIFIER_VALUE_HEALTH_MAX_label",
    bulletresist: "#MODIFIER_VALUE_BULLET_ARMOR_DAMAGE_RESIST_label",
    spiritresist: "#MODIFIER_VALUE_TECH_RESIST_label",
    movespeed: "#MODIFIER_VALUE_MOVEMENT_SPEED_MAX_label",
    spirit: "#MODIFIER_VALUE_TECH_POWER_label",
    cd: "#MODIFIER_VALUE_COOLDOWN_REDUCTION_PERCENTAGE_label",
    range: "#MODIFIER_VALUE_TECH_RANGE_PERCENT_label"
};
const messages = $.GetContextPanel();
const lastSeen = new Map();
const totals = new Map();
let inHideout = null;
let statsByName = null;

$.Msg(TAG + " counter loaded");

function debug(message) {
    if (DEBUG) {
        $.Msg(TAG + " " + message);
    }
}

function findRoot() {
    let panel = $.GetContextPanel();
    while (panel.GetParent()) {
        panel = panel.GetParent();
    }
    return panel;
}

function clean(text) {
    return text.replace(/<[^>]*>/g, "").replace(/\s+/g, " ").trim();
}

function parseBuff(text) {
    const match = /^\+([\d.,]+)\s*(%|m)?\s+(.+)$/.exec(text);
    if (!match) {
        return null;
    }
    return {
        value: parseFloat(match[1].replace(",", ".")),
        unit: match[2] || "",
        name: match[3]
    };
}

function normalize(name) {
    return clean(name).toLowerCase();
}

// Every name a stat can have in a message: its label, and the wording of the game's pickup sentences, which differs
// from the label in some languages (Spanish: "Daño del arma", but "+3 % de daño del arma").
function statNames() {
    const names = new Map();
    for (const group of GROUPS) {
        for (const key of group.stats) {
            names.set(normalize($.Localize(key)), key);
        }
    }
    for (const token of Object.keys(PICKUPS)) {
        for (const level of ["", "_lv2", "_lv3"]) {
            const buff = parseBuff(clean($.Localize("#" + token + "_permanent_pickup_label" + level)));
            if (buff) {
                names.set(normalize(buff.name), PICKUPS[token]);
            }
        }
    }
    return names;
}

function findStat(name) {
    statsByName = statsByName || statNames();
    return statsByName.get(normalize(name));
}

function addBuff(stat, buff) {
    const entry = totals.get(stat) || { count: 0, sum: 0, unit: buff.unit };
    entry.count += 1;
    entry.sum += buff.value;
    totals.set(stat, entry);
}

function publish() {
    messages.SetAttributeString(TOTALS_ATTRIBUTE, JSON.stringify(Array.from(totals)));
}

function isInHideout(root) {
    const panels = [root, root.FindChildTraverse("Hud")];
    return panels.some(panel => panel && (panel.BHasClass("connectedToHideout") || panel.BHasClass("InHideout")));
}

function checkMatchChange(root) {
    const now = isInHideout(root);
    if (inHideout !== null && now !== inHideout) {
        totals.clear();
        publish();
        debug("reset: " + (now ? "entered hideout" : "left hideout"));
    }
    inHideout = now;
}

function scan() {
    $.Schedule(0.1, scan);
    checkMatchChange(findRoot());
    const containers = messages.Children();
    for (let i = 0; i < containers.length; i++) {
        const container = containers[i];
        const label = container.FindChildTraverse("MessageLabel");
        const text = label ? clean(label.text) : "";
        const showing = container.BHasClass("ShowingModifierMessage");
        const prev = lastSeen.get(container) || { showing: false, text: "" };
        lastSeen.set(container, { showing: showing, text: text });
        if (!showing || (prev.showing && prev.text === text)) {
            continue;
        }
        const isBuff = container.BHasClass("IsBuff");
        const noAbilityImage = container.BHasClass("NoAbilityImage");
        const buff = isBuff && noAbilityImage ? parseBuff(text) : null;
        const stat = buff ? findStat(buff.name) : undefined;
        const counted = stat !== undefined;
        if (counted) {
            addBuff(stat, buff);
            publish();
        }
        debug("#" + i + " " + (counted ? "counted" : "ignored") + ": " + text + " [buff: " + isBuff + ", noAbilityImage: " + noAbilityImage + "]");
    }
}

scan();
