/*
 * KeywordAlerts, a Vencord plugin
 * Copyright (c) 2026 lucas.vmm
 * SPDX-License-Identifier: GPL-3.0-or-later
 */

import "./styles.css";

import { NavContextMenuPatchCallback } from "@api/ContextMenu";
import * as DataStore from "@api/DataStore";
import { showNotification } from "@api/Notifications";
import { definePluginSettings } from "@api/Settings";
import { classNameFactory } from "@utils/css";
import definePlugin, { OptionType } from "@utils/types";
import { Guild, RenderModalProps } from "@vencord/discord-types";
import {
    ChannelStore,
    GuildStore,
    Menu,
    Modal,
    NavigationRouter,
    openModal,
    SelectedChannelStore,
    UserStore,
    useState
} from "@webpack/common";

export const AUTHOR = { name: "lucas.vmm", id: 418195992605884427n };

const KEY = "KeywordAlerts_v1";
const MAX_HISTORY = 100;
const cl = classNameFactory("vc-ka-");

interface Hit {
    id: string;
    channelId: string;
    guildId?: string;
    author: string;
    avatar?: string;
    content: string;
    keyword: string;
    at: number;
}

let history: Hit[] = [];
let patterns: [string, RegExp][] = [];

function escape(s: string) {
    return s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function compile() {
    patterns = [];
    for (const raw of settings.store.keywords.split(/[\n,]/).map(k => k.trim()).filter(Boolean)) {
        try {
            const re = /^\/(.+)\/([a-z]*)$/.exec(raw);
            if (re) patterns.push([raw, new RegExp(re[1], re[2].includes("i") ? re[2] : re[2] + "i")]);
            else if (settings.store.wholeWord) patterns.push([raw, new RegExp(`(?<![\\p{L}\\p{N}_])${escape(raw)}(?![\\p{L}\\p{N}_])`, "iu")]);
            else patterns.push([raw, new RegExp(escape(raw), "i")]);
        } catch { /* invalid regex, skip it */ }
    }
}

const ignored = () => new Set(settings.store.ignoredServers.split(",").map(s => s.trim()).filter(Boolean));

function setIgnored(guildId: string, ignore: boolean) {
    const set = ignored();
    if (ignore) set.add(guildId);
    else set.delete(guildId);
    settings.store.ignoredServers = [...set].join(",");
}

function jump(h: Hit) {
    NavigationRouter.transitionTo(`/channels/${h.guildId ?? "@me"}/${h.channelId}/${h.id}`);
}

function onMessage(message: any, guildId?: string) {
    if (!message?.content || !patterns.length) return;
    const me = UserStore.getCurrentUser();
    if (!me || message.author?.id === me.id) return;
    if (settings.store.ignoreBots && message.author?.bot) return;
    if (guildId && ignored().has(guildId)) return;
    if (!guildId && !settings.store.includeDMs) return;
    if (!settings.store.alertInOpenChannel && SelectedChannelStore.getChannelId() === message.channel_id && document.hasFocus()) return;

    const match = patterns.find(([, re]) => re.test(message.content));
    if (!match) return;

    const author = message.author.global_name ?? message.author.username;
    const avatar = message.author.avatar
        ? `https://cdn.discordapp.com/avatars/${message.author.id}/${message.author.avatar}.png?size=64`
        : undefined;
    const hit: Hit = { id: message.id, channelId: message.channel_id, guildId, author, avatar, content: message.content.slice(0, 300), keyword: match[0], at: Date.now() };

    history = [hit, ...history].slice(0, MAX_HISTORY);
    void DataStore.set(KEY, history);

    const channel = ChannelStore.getChannel(message.channel_id);
    const where = guildId ? `${GuildStore.getGuild(guildId)?.name ?? "Server"} #${channel?.name ?? ""}` : "DM";
    void showNotification({
        title: `🔔 "${match[0]}" — ${author} in ${where}`,
        body: hit.content,
        icon: avatar,
        onClick: () => jump(hit)
    });
}

function Highlight({ text, keyword }: { text: string; keyword: string; }) {
    const re = patterns.find(([k]) => k === keyword)?.[1];
    const m = re ? new RegExp(re.source, re.flags.replace("g", "")).exec(text) : null;
    if (!m) return <>{text}</>;
    return <>{text.slice(0, m.index)}<span className={cl("hit")}>{m[0]}</span>{text.slice(m.index + m[0].length)}</>;
}

function HistoryModal({ modalProps }: { modalProps: RenderModalProps; }) {
    const [list, setList] = useState(history);
    return (
        <Modal {...modalProps} size="md" title="Keyword alerts" subtitle={patterns.length ? `Watching: ${patterns.map(([k]) => k).join(", ")}` : "No keywords yet: add them in the plugin settings."}
            actions={[
                { text: "Clear", variant: "secondary", onClick: () => { history = []; void DataStore.set(KEY, history); setList([]); } },
                { text: "Close", variant: "primary", onClick: modalProps.onClose }
            ]}>
            <div className={cl("content")}>
                {!list.length && <p className={cl("note")}>No matches yet.</p>}
                {list.map(h => (
                    <div key={h.id} className={cl("item")} onClick={() => { modalProps.onClose(); jump(h); }}>
                        {h.avatar && <img className={cl("avatar")} src={h.avatar} alt="" />}
                        <div className={cl("body")}>
                            <div className={cl("meta")}>
                                <b>{h.author}</b> · {h.guildId ? GuildStore.getGuild(h.guildId)?.name ?? "Server" : "DM"} · {new Date(h.at).toLocaleString()}
                            </div>
                            <Highlight text={h.content} keyword={h.keyword} />
                        </div>
                    </div>
                ))}
            </div>
        </Modal>
    );
}

export const openHistory = () => openModal(props => <HistoryModal modalProps={props} />);

const guildMenu: NavContextMenuPatchCallback = (children, { guild }: { guild?: Guild; }) => {
    if (!guild) return;
    const off = ignored().has(guild.id);
    children.push(
        <Menu.MenuCheckboxItem
            id="vc-ka-toggle"
            label="Keyword alerts here"
            checked={!off}
            action={() => setIgnored(guild.id, !off)}
        />
    );
};

const settings = definePluginSettings({
    keywords: {
        type: OptionType.STRING,
        description: "Words to watch, separated by commas or new lines. Use /regex/ for patterns.",
        default: "",
        multiline: true,
        onChange: () => compile()
    },
    wholeWord: {
        type: OptionType.BOOLEAN,
        description: "Only match whole words (\"cat\" won't match \"category\")",
        default: true,
        onChange: () => compile()
    },
    includeDMs: {
        type: OptionType.BOOLEAN,
        description: "Also alert for messages in DMs and group chats",
        default: false
    },
    ignoreBots: {
        type: OptionType.BOOLEAN,
        description: "Ignore messages from bots",
        default: true
    },
    alertInOpenChannel: {
        type: OptionType.BOOLEAN,
        description: "Alert even when you're already looking at that channel",
        default: false
    },
    ignoredServers: {
        type: OptionType.STRING,
        description: "Servers with alerts turned off (right-click a server to change)",
        default: "",
        hidden: true
    }
});

export default definePlugin({
    name: "KeywordAlerts",
    description: "Get notified when someone says a word you care about (your name, a game, \"giveaway\"...) in any server. Right-click a server to turn it off there; /keywords shows past matches.",
    tags: ["Notifications", "Utility"],
    authors: [AUTHOR],
    searchTerms: ["keyword", "highlight", "notify", "mention", "word", "alert"],
    settings,

    contextMenus: { "guild-context": guildMenu },
    toolboxActions: { "Keyword alerts": openHistory },
    commands: [{
        name: "keywords",
        description: "See messages that matched your keywords",
        execute: () => { openHistory(); }
    }],

    flux: {
        MESSAGE_CREATE({ message, optimistic, guildId }: { message: any; optimistic: boolean; guildId?: string; }) {
            if (optimistic) return;
            onMessage(message, guildId ?? ChannelStore.getChannel(message?.channel_id)?.guild_id ?? undefined);
        }
    },

    async start() {
        compile();
        history = (await DataStore.get<Hit[]>(KEY)) ?? [];
    }
});
