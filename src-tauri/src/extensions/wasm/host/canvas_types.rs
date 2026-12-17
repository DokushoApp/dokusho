//! Canvas data a source sends to the host (paths, colours, stroke styles), decoded with postcard.
use serde::{Deserialize, Serialize};

/// A 2D point.
#[derive(Debug, PartialEq, Clone, Copy, Serialize, Deserialize)]
pub struct Point {
    pub x: f32,
    pub y: f32,
}

#[derive(Debug, PartialEq, Serialize, Deserialize)]
pub enum PathOp {
    MoveTo(Point),
    LineTo(Point),
    QuadTo(Point, Point),
    CubicTo(Point, Point, Point),
    Arc(Point, f32, f32, f32),
    Close,
}

/// A 2D path.
#[derive(Debug, Serialize, Deserialize, Default)]
pub struct Path {
    pub ops: Vec<PathOp>,
}

impl PartialEq for Path {
    fn eq(&self, other: &Self) -> bool {
        self.ops == other.ops
    }
}

/// A color with red, green, blue, and alpha components.
#[derive(Debug, Clone, Copy, PartialEq, Serialize, Deserialize)]
pub struct Color {
    pub red: f32,
    pub green: f32,
    pub blue: f32,
    pub alpha: f32,
}

impl Color {
    /// Creates a new color with the given components.
    pub fn new(red: f32, green: f32, blue: f32, alpha: f32) -> Self {
        Self {
            red,
            green,
            blue,
            alpha,
        }
    }

    /// The color black.
    pub fn black() -> Self {
        Self::new(0.0, 0.0, 0.0, 1.0)
    }
}

impl Default for Color {
    fn default() -> Self {
        Self::black()
    }
}

/// The endpoint style of a line.
#[derive(Debug, Clone, Copy, PartialEq, Eq, Default, Serialize, Deserialize)]
pub enum LineCap {
    Round,
    Square,
    #[default]
    Butt,
}

/// The style of connected line joins.
#[derive(Debug, Clone, Copy, PartialEq, Eq, Default, Serialize, Deserialize)]
pub enum LineJoin {
    Round,
    Bevel,
    #[default]
    Miter,
}

/// The configuration options for drawing strokes.
#[derive(Debug, Clone, PartialEq, Serialize, Deserialize)]
pub struct StrokeStyle {
    pub color: Color,
    pub width: f32,
    pub cap: LineCap,
    pub join: LineJoin,
    pub miter_limit: f32,
    pub dash_array: Vec<f32>,
    pub dash_offset: f32,
}

impl Default for StrokeStyle {
    fn default() -> Self {
        Self {
            color: Default::default(),
            width: 1.,
            cap: Default::default(),
            join: Default::default(),
            miter_limit: 10.,
            dash_array: Vec::new(),
            dash_offset: 0.,
        }
    }
}

/// A standard typeface weight.
#[derive(Debug, Clone, Copy, PartialEq, Eq, Default)]
pub enum FontWeight {
    UltraLight = 0,
    Thin = 1,
    Light = 2,
    #[default]
    Regular = 3,
    Medium = 4,
    Semibold = 5,
    Bold = 6,
    Heavy = 7,
    Black = 8,
}

impl From<u8> for FontWeight {
    fn from(value: u8) -> Self {
        match value {
            0 => FontWeight::UltraLight,
            1 => FontWeight::Thin,
            2 => FontWeight::Light,
            3 => FontWeight::Regular,
            4 => FontWeight::Medium,
            5 => FontWeight::Semibold,
            6 => FontWeight::Bold,
            7 => FontWeight::Heavy,
            8 => FontWeight::Black,
            _ => FontWeight::Regular,
        }
    }
}
