// Buff Tracker, display half: lists the buffs counted by bufftracker_counter.js while Extra Info (Alt) is held.
// The stat panel this runs in can be deleted and made again at any time, so it keeps no totals of its own.
"use strict";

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
const GAP = 8;
let totals = new Map();
let lastTotals = "";
let lastMargin = "";

function findRoot() {
    let panel = $.GetContextPanel();
    while (panel.GetParent()) {
        panel = panel.GetParent();
    }
    return panel;
}

function formatRow(name, entry) {
    const sum = Math.round(entry.sum * 100) / 100;
    return name + " ×" + entry.count + " (+" + sum + entry.unit + ")";
}

function addLabel(list, classes, text) {
    const label = $.CreatePanel("Label", list, "");
    for (const cssClass of classes) {
        label.AddClass(cssClass);
    }
    label.text = text;
}

function render() {
    const list = $.GetContextPanel().FindChildTraverse("BuffTrackerList");
    if (!list) {
        return;
    }
    list.RemoveAndDeleteChildren();
    for (const group of GROUPS) {
        const stats = group.stats.filter(key => totals.has(key));
        if (stats.length === 0) {
            continue;
        }
        addLabel(list, ["BuffGroupTitle", group.cssClass], $.Localize(group.title));
        for (const key of stats) {
            addLabel(list, ["BuffRow"], formatRow($.Localize(key), totals.get(key)));
        }
    }
}

function isValid(n) {
    return Number.isFinite(n) && Math.abs(n) < 100000;
}

function statsTop(statList) {
    let top = statList.actuallayoutheight;
    for (const column of statList.Children()) {
        for (const row of column.Children()) {
            const y = column.actualyoffset + row.actualyoffset;
            if (row.actuallayoutheight > 0 && isValid(y)) {
                top = Math.min(top, y);
            }
        }
    }
    return statList.actualyoffset + top;
}

function updatePosition() {
    const context = $.GetContextPanel();
    const tracker = context.FindChildTraverse("BuffTracker");
    const statList = context.FindChildTraverse("StatList");
    // Without the stat rows (HUD++ can hide them) the margin from the style sheet stays.
    if (!tracker || !statList || !(statList.actuallayoutheight > 0)) {
        return;
    }
    const scale = statList.actualuiscale_y;
    const top = statsTop(statList);
    const height = tracker.GetParent().actuallayoutheight;
    if (!(scale > 0) || !isValid(top) || !isValid(height)) {
        return;
    }
    const margin = Math.round((height - top) / scale + GAP) + "px";
    if (margin !== lastMargin) {
        tracker.style.marginBottom = margin;
        lastMargin = margin;
    }
}

function updateTotals() {
    const messages = findRoot().FindChildTraverse("ModifierMessages");
    const json = messages ? messages.GetAttributeString(TOTALS_ATTRIBUTE, "") : "";
    if (json !== lastTotals) {
        lastTotals = json;
        totals = new Map(json ? JSON.parse(json) : []);
        render();
    }
}

function update() {
    $.Schedule(0.1, update);
    updatePosition();
    updateTotals();
}

update();
