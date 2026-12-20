# Finewire

A small signals-based UI framework. A component's setup runs **once**; a state change patches only the DOM nodes that read that state.

The one rule: a `${}` hole is **live if you give it a function** and **fixed if you give it a value**.

| Page | What's in it |
|---|---|
| [Getting Started](Getting-Started) | install, project layout, first app |
| [Signals](Signals) | `signal`, `computed`, `effect`, batching, cleanup |
| [Templates and Reactivity](Templates-and-Reactivity) | holes, attributes, events |
| [Components](Components) | props, lifecycle, lists, conditionals |
| [Sharing State](Sharing-State) | services and data between unrelated components |
| [Forms](Forms) | two-way binding, validation, submit |
| [Routing](Routing) | file-based routes, params, navigation |
| [Guards and Auth](Guards-and-Auth) | protected routes |
| [Mental Model vs React](Mental-Model-vs-React) | for React developers |
| [API Reference](API-Reference) | every export |
| [Gotchas and FAQ](Gotchas-and-FAQ) | common mistakes and known limits |
