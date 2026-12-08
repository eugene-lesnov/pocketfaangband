import createFAangband from "./faangband.js";
import { maxLoreBytes, validateSave, validateLore } from "./save-transfer.js";

self.onmessage = async ({ data: { data, lore, userDirectory } }) => {
    self.onmessage = null;
    let game;
    const failure = () => self.postMessage({ ok: false, message: lore && !game?.checkingSave ?
        "FAangband could not read the monster memory. Choose lore.txt from FAangband 2.0.1." :
        "FAangband could not load the save. It may be damaged or incompatible with FAangband 2.0.1." });
    try {
        validateSave(data);
        if (lore !== undefined && (!(lore instanceof Uint8Array) || !lore.length || lore.length > maxLoreBytes)) {
            throw new Error("Invalid monster memory file.");
        }
        if (lore) validateLore(lore);
    } catch (error) {
        self.postMessage({ ok: false, message: error.message });
        return;
    }
    try {
        game = await createFAangband({
            validateImport: true,
            usesDpad: () => false,
            takeInput: () => undefined,
            flushInput() {},
            sendFrame() {},
            sendWorld() {},
            printErr() {},
            onAbort: failure,
            onExit: failure,
            requestInput: failure,
            waitForInput: () => new Promise(() => {}),
        });
        game.FS.mkdirTree(userDirectory);
        game.FS.writeFile("/import-save", data);
        if (lore) game.FS.writeFile(userDirectory + "/lore.txt", lore);
        game.callMain(["-uPLAYER"]);
    } catch {
        failure();
    }
};
