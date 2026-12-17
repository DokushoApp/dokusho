use std::collections::HashMap;

#[derive(Debug, Clone)]
pub enum DefaultValue {
    Data(Vec<u8>),
    Bool(bool),
    Int(i32),
    Float(f32),
    String(String),
    StringArray(Vec<String>),
    Null,
}

#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum DefaultKind {
    Data,
    Bool,
    Int,
    Float,
    String,
    StringArray,
    Null,
}

impl From<u8> for DefaultKind {
    fn from(value: u8) -> Self {
        match value {
            0 => Self::Data,
            1 => Self::Bool,
            2 => Self::Int,
            3 => Self::Float,
            4 => Self::String,
            5 => Self::StringArray,
            6 => Self::Null,
            _ => panic!("Invalid default kind"),
        }
    }
}

#[derive(Debug, Clone, Default)]
pub struct UserDefaults(HashMap<String, DefaultValue>);

impl UserDefaults {
    pub fn new() -> Self {
        UserDefaults::default()
    }
}

impl UserDefaults {
    pub fn get(&self, key: &str) -> Option<&DefaultValue> {
        self.0.get(key)
    }

    pub fn set(&mut self, key: String, value: DefaultValue) {
        self.0.insert(key, value);
    }
}
