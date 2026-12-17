use serde::Serialize;

/// What an import made: the webview turns it into a library entry.
#[derive(Serialize, Debug)]
pub struct Imported {
    pub id: String,
    pub path: String,
    pub cover: String,
}
