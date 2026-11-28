import { Route, Router } from '@solidjs/router'
import { Component, JSX } from 'solid-js'

export const HOME = '/'
export const PLAYERS = '/players'
export const USER_PROFILE = '/profile'

export function Routes(props: { root: Component }): JSX.Element {
  return (
    <Router root={props.root}>
      <Route path={HOME} component={() => <div>Home</div>} />
    </Router>
  )
}
